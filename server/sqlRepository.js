import { getPool, sql } from './db.js';

// Ánh xạ trạng thái giữa Web (store.js) <-> SQL Server (CHECK constraint)
const STATUS_TO_SQL = {
  pending_deposit: 'ChoXacNhan',
  confirmed: 'DaXacNhan',
  checked_in: 'DaNhanBan',
  completed: 'HoanThanh',
  cancelled: 'Huy',
  no_show: 'NoShow',
};

const PAYMENT_TO_SQL = {
  VietQR: 'VNPay_Sandbox',
  VNPay_Sandbox: 'VNPay_Sandbox',
  MoMo: 'MoMo_Sandbox',
  MoMo_Sandbox: 'MoMo_Sandbox',
  Cash: 'TienMat',
  TienMat: 'TienMat',
};

const EVENT_STATUS_TO_SQL = {
  pending: 'ChoTuVan',
  confirmed: 'DaChot',
  completed: 'HoanThanh',
  cancelled: 'Huy',
};

// 1. Tạo đơn đặt bàn bằng Stored Procedure sp_TaoDonDatBan + lưu ChiTietDatMon
export async function insertReservationToSql(reservation) {
  const pool = await getPool();
  const maBan = reservation.tableCode || reservation.tableId;

  const spResult = await pool
    .request()
    .input('p_MaNguoiDung', sql.Int, null)
    .input('p_MaBan', sql.VarChar(10), maBan)
    .input('p_TenKhach', sql.NVarChar(100), reservation.customerName)
    .input('p_SoDienThoai', sql.VarChar(15), reservation.phone)
    .input('p_Email', sql.VarChar(150), reservation.email || 'khach@mocnhiendining.vn')
    .input('p_NgayDat', sql.Date, reservation.date)
    .input('p_KhungGio', sql.VarChar(20), reservation.timeSlot)
    .input('p_SoKhach', sql.Int, reservation.guests)
    .input('p_GhiChu', sql.NVarChar(sql.MAX), `[${reservation.code}] ${reservation.note || ''}`.trim())
    .execute('sp_TaoDonDatBan');

  const maDat = spResult.recordset?.[0]?.MaDatMoi;
  if (!maDat) return null;

  // Cập nhật tiền cọc, trạng thái thanh toán nếu khách đã cọc ngay
  const trangThai = STATUS_TO_SQL[reservation.status] || 'ChoXacNhan';
  const phuongThuc = reservation.depositPaid
    ? PAYMENT_TO_SQL[reservation.paymentMethod] || 'VNPay_Sandbox'
    : 'ChuaThanhToan';

  await pool
    .request()
    .input('MaDat', sql.Int, maDat)
    .input('TienCoc', sql.Decimal(12, 0), reservation.depositAmount || 0)
    .input('DaCoc', sql.Bit, reservation.depositPaid ? 1 : 0)
    .input('PhuongThuc', sql.NVarChar(30), phuongThuc)
    .input('TrangThai', sql.NVarChar(30), trangThai)
    .query(`
      UPDATE DatBan
      SET TienCoc = @TienCoc, DaCoc = @DaCoc, PhuongThuc = @PhuongThuc, TrangThai = @TrangThai
      WHERE MaDat = @MaDat
    `);

  // Lưu món đặt trước vào ChiTietDatMon (khớp theo TenMon trong bảng MonAn)
  for (const item of reservation.preOrderItems || []) {
    const monRs = await pool
      .request()
      .input('TenMon', sql.NVarChar(150), item.name)
      .query('SELECT TOP 1 MaMon FROM MonAn WHERE TenMon = @TenMon');

    const maMon = monRs.recordset?.[0]?.MaMon;
    if (maMon) {
      await pool
        .request()
        .input('MaDat', sql.Int, maDat)
        .input('MaMon', sql.Int, maMon)
        .input('SoLuong', sql.Int, item.quantity)
        .input('DonGia', sql.Decimal(12, 0), item.price)
        .query(`
          INSERT INTO ChiTietDatMon (MaDat, MaMon, SoLuong, DonGia)
          VALUES (@MaDat, @MaMon, @SoLuong, @DonGia)
        `);
    }
  }

  return maDat;
}

// 2. Cập nhật trạng thái / đổi bàn / xác nhận cọc trong bảng DatBan
export async function updateReservationInSql(reservation) {
  const pool = await getPool();
  const trangThai = STATUS_TO_SQL[reservation.status] || 'ChoXacNhan';
  const phuongThuc = reservation.depositPaid
    ? PAYMENT_TO_SQL[reservation.paymentMethod] || 'VNPay_Sandbox'
    : 'ChuaThanhToan';

  await pool
    .request()
    .input('MaCode', sql.NVarChar(50), `[${reservation.code}]%`)
    .input('MaBan', sql.VarChar(10), reservation.tableCode)
    .input('NgayDat', sql.Date, reservation.date)
    .input('KhungGio', sql.VarChar(20), reservation.timeSlot)
    .input('SoKhach', sql.Int, reservation.guests)
    .input('DaCoc', sql.Bit, reservation.depositPaid ? 1 : 0)
    .input('PhuongThuc', sql.NVarChar(30), phuongThuc)
    .input('TrangThai', sql.NVarChar(30), trangThai)
    .query(`
      UPDATE DatBan
      SET MaBan = @MaBan,
          NgayDat = @NgayDat,
          KhungGio = @KhungGio,
          SoKhach = @SoKhach,
          DaCoc = @DaCoc,
          PhuongThuc = @PhuongThuc,
          TrangThai = @TrangThai
      WHERE GhiChu LIKE @MaCode
    `);
}

// 3. Lưu yêu cầu đặt tiệc vào bảng DatTiec (đảm bảo SoKhach >= 10 theo CHECK constraint)
export async function insertEventToSql(evt) {
  const pool = await getPool();
  await pool
    .request()
    .input('TenKhach', sql.NVarChar(100), evt.customerName)
    .input('SoDienThoai', sql.VarChar(15), evt.phone)
    .input('GoiTiec', sql.NVarChar(100), evt.eventType)
    .input('NgayDat', sql.Date, evt.date)
    .input('KhungGio', sql.VarChar(20), evt.timeSlot)
    .input('SoKhach', sql.Int, Math.max(10, Number(evt.guests) || 10))
    .input('TongDuToan', sql.Decimal(14, 0), evt.estimatedTotal || 0)
    .input('TienCoc', sql.Decimal(14, 0), evt.depositRequired || 0)
    .input('TrangThai', sql.NVarChar(30), EVENT_STATUS_TO_SQL[evt.status] || 'ChoTuVan')
    .query(`
      INSERT INTO DatTiec (TenKhach, SoDienThoai, GoiTiec, NgayDat, KhungGio, SoKhach, TongDuToan, TienCoc, TrangThai)
      VALUES (@TenKhach, @SoDienThoai, @GoiTiec, @NgayDat, @KhungGio, @SoKhach, @TongDuToan, @TienCoc, @TrangThai)
    `);
}

// 4. Lưu đánh giá vào bảng DanhGia (nếu khớp MaDat trong DatBan)
export async function insertReviewToSql(review) {
  if (!review.reservationCode) return;
  const pool = await getPool();
  const findRs = await pool
    .request()
    .input('MaCode', sql.NVarChar(50), `[${review.reservationCode}]%`)
    .query('SELECT TOP 1 MaDat FROM DatBan WHERE GhiChu LIKE @MaCode');

  const maDat = findRs.recordset?.[0]?.MaDat;
  if (!maDat) return;

  await pool
    .request()
    .input('MaDat', sql.Int, maDat)
    .input('TenKhach', sql.NVarChar(100), review.customerName)
    .input('SoSao', sql.Int, review.rating)
    .input('NoiDung', sql.NVarChar(sql.MAX), review.comment)
    .query(`
      IF NOT EXISTS (SELECT 1 FROM DanhGia WHERE MaDat = @MaDat)
      INSERT INTO DanhGia (MaDat, TenKhach, SoSao, NoiDung)
      VALUES (@MaDat, @TenKhach, @SoSao, @NoiDung)
    `);
}

// 5. Cập nhật trạng thái phục vụ món ăn trong bảng MonAn
export async function updateMenuAvailabilityInSql(tenMon, available) {
  const pool = await getPool();
  await pool
    .request()
    .input('TenMon', sql.NVarChar(150), tenMon)
    .input('ConPhucVu', sql.Bit, available ? 1 : 0)
    .query('UPDATE MonAn SET ConPhucVu = @ConPhucVu WHERE TenMon = @TenMon');
}

// 6. Kiểm tra nhanh số lượng bản ghi thực tế trong SQL Server (dùng để demo cho giảng viên)
export async function getSqlDatabaseSummary() {
  const pool = await getPool();
  const rs = await pool.request().query(`
    SELECT
      (SELECT COUNT(*) FROM NguoiDung) AS NguoiDung,
      (SELECT COUNT(*) FROM BanAn) AS BanAn,
      (SELECT COUNT(*) FROM DanhMuc) AS DanhMuc,
      (SELECT COUNT(*) FROM MonAn) AS MonAn,
      (SELECT COUNT(*) FROM DatBan) AS DatBan,
      (SELECT COUNT(*) FROM ChiTietDatMon) AS ChiTietDatMon,
      (SELECT COUNT(*) FROM DanhGia) AS DanhGia,
      (SELECT COUNT(*) FROM DatTiec) AS DatTiec
  `);
  return rs.recordset[0];
}