IF NOT EXISTS (SELECT name FROM sys.databases WHERE name = N'moc_nhien_dining')
BEGIN
    CREATE DATABASE moc_nhien_dining;
END
GO
USE moc_nhien_dining;
GO

-- 1. Bảng NguoiDung
CREATE TABLE NguoiDung (
    MaNguoiDung INT IDENTITY(1,1) PRIMARY KEY,
    HoTen NVARCHAR(100) NOT NULL,
    Email VARCHAR(150) NOT NULL UNIQUE,
    MatKhauHash VARCHAR(255) NOT NULL,
    VaiTro NVARCHAR(20) NOT NULL DEFAULT N'KhachHang' CHECK (VaiTro IN (N'KhachHang', N'LeTan', N'Bep', N'Admin')),
    DongYDuLieu BIT NOT NULL DEFAULT 1,
    NgayTao DATETIME DEFAULT GETDATE()
);

-- 2. Bảng BanAn
CREATE TABLE BanAn (
    MaBan VARCHAR(10) PRIMARY KEY,
    TenBan NVARCHAR(50) NOT NULL,
    KhuVuc NVARCHAR(20) NOT NULL CHECK (KhuVuc IN (N'SanhChinh', N'SanVuon', N'PhongVIP')),
    SucChua INT NOT NULL CHECK (SucChua > 0),
    TienCocBan DECIMAL(12, 0) NOT NULL DEFAULT 0
);

-- 3. Bảng DanhMuc
CREATE TABLE DanhMuc (
    MaDanhMuc INT IDENTITY(1,1) PRIMARY KEY,
    TenDanhMuc NVARCHAR(100) NOT NULL UNIQUE
);

-- 4. Bảng MonAn
CREATE TABLE MonAn (
    MaMon INT IDENTITY(1,1) PRIMARY KEY,
    MaDanhMuc INT NOT NULL,
    TenMon NVARCHAR(150) NOT NULL,
    Gia DECIMAL(12, 0) NOT NULL CHECK (Gia >= 0),
    ConPhucVu BIT NOT NULL DEFAULT 1,
    CONSTRAINT fk_monan_danhmuc FOREIGN KEY (MaDanhMuc) REFERENCES DanhMuc(MaDanhMuc)
);

-- 5. Bảng DatBan
CREATE TABLE DatBan (
    MaDat INT IDENTITY(1,1) PRIMARY KEY,
    MaNguoiDung INT NULL,
    MaBan VARCHAR(10) NOT NULL,
    TenKhach NVARCHAR(100) NOT NULL,
    SoDienThoai VARCHAR(15) NOT NULL,
    Email VARCHAR(150) NOT NULL,
    NgayDat DATE NOT NULL,
    KhungGio VARCHAR(20) NOT NULL,
    SoKhach INT NOT NULL CHECK (SoKhach > 0),
    GhiChu NVARCHAR(MAX) NULL,
    TienCoc DECIMAL(12, 0) NOT NULL DEFAULT 0,
    DaCoc BIT NOT NULL DEFAULT 0,
    PhuongThuc NVARCHAR(30) DEFAULT N'ChuaThanhToan' CHECK (PhuongThuc IN (N'ChuaThanhToan', N'VNPay_Sandbox', N'MoMo_Sandbox', N'TienMat')),
    TrangThai NVARCHAR(30) NOT NULL DEFAULT N'ChoXacNhan' CHECK (TrangThai IN (N'ChoXacNhan', N'DaXacNhan', N'DaNhanBan', N'HoanThanh', N'Huy', N'NoShow')),
    NgayTao DATETIME DEFAULT GETDATE(),
    CONSTRAINT fk_datban_nguoidung FOREIGN KEY (MaNguoiDung) REFERENCES NguoiDung(MaNguoiDung) ON DELETE SET NULL,
    CONSTRAINT fk_datban_banan FOREIGN KEY (MaBan) REFERENCES BanAn(MaBan)
);

-- Chỉ mục lọc chống trùng bàn (thay cho cột sinh tự động trong MySQL)
CREATE UNIQUE INDEX uq_chong_trung_ban
ON DatBan (MaBan, NgayDat, KhungGio)
WHERE TrangThai IN (N'ChoXacNhan', N'DaXacNhan', N'DaNhanBan');

-- 6. Bảng ChiTietDatMon
CREATE TABLE ChiTietDatMon (
    MaDat INT NOT NULL,
    MaMon INT NOT NULL,
    SoLuong INT NOT NULL CHECK (SoLuong > 0),
    DonGia DECIMAL(12, 0) NOT NULL CHECK (DonGia >= 0),
    PRIMARY KEY (MaDat, MaMon),
    CONSTRAINT fk_ctdm_datban FOREIGN KEY (MaDat) REFERENCES DatBan(MaDat) ON DELETE CASCADE,
    CONSTRAINT fk_ctdm_monan FOREIGN KEY (MaMon) REFERENCES MonAn(MaMon)
);

-- 7. Bảng DanhGia
CREATE TABLE DanhGia (
    MaDanhGia INT IDENTITY(1,1) PRIMARY KEY,
    MaDat INT NOT NULL UNIQUE,
    TenKhach NVARCHAR(100) NOT NULL,
    SoSao INT NOT NULL CHECK (SoSao BETWEEN 1 AND 5),
    NoiDung NVARCHAR(MAX) NULL,
    NgayTao DATETIME DEFAULT GETDATE(),
    CONSTRAINT fk_danhgia_datban FOREIGN KEY (MaDat) REFERENCES DatBan(MaDat) ON DELETE CASCADE
);

-- 8. Bảng DatTiec
CREATE TABLE DatTiec (
    MaTiec INT IDENTITY(1,1) PRIMARY KEY,
    TenKhach NVARCHAR(100) NOT NULL,
    SoDienThoai VARCHAR(15) NOT NULL,
    GoiTiec NVARCHAR(100) NOT NULL,
    NgayDat DATE NOT NULL,
    KhungGio VARCHAR(20) NOT NULL,
    SoKhach INT NOT NULL CHECK (SoKhach >= 10),
    TongDuToan DECIMAL(14, 0) NOT NULL DEFAULT 0,
    TienCoc DECIMAL(14, 0) NOT NULL DEFAULT 0,
    TrangThai NVARCHAR(30) NOT NULL DEFAULT N'ChoTuVan' CHECK (TrangThai IN (N'ChoTuVan', N'DaChot', N'HoanThanh', N'Huy'))
);
GO

-- STORED PROCEDURE: ĐẶT BÀN AN TOÀN CHỐNG TRÙNG LỊCH
CREATE PROCEDURE sp_TaoDonDatBan
    @p_MaNguoiDung INT,
    @p_MaBan VARCHAR(10),
    @p_TenKhach NVARCHAR(100),
    @p_SoDienThoai VARCHAR(15),
    @p_Email VARCHAR(150),
    @p_NgayDat DATE,
    @p_KhungGio VARCHAR(20),
    @p_SoKhach INT,
    @p_GhiChu NVARCHAR(MAX)
AS
BEGIN
    SET NOCOUNT ON;
    DECLARE @v_SucChua INT;
    DECLARE @v_TienCoc DECIMAL(12,0);

    BEGIN TRY
        BEGIN TRANSACTION;
            SELECT @v_SucChua = SucChua, @v_TienCoc = TienCocBan
            FROM BanAn WITH (UPDLOCK, ROWLOCK)
            WHERE MaBan = @p_MaBan;

            IF @v_SucChua IS NULL
                THROW 50001, N'Mã bàn không tồn tại.', 1;

            IF @p_SoKhach > @v_SucChua
                THROW 50002, N'Số khách vượt quá sức chứa của bàn.', 1;

            INSERT INTO DatBan (MaNguoiDung, MaBan, TenKhach, SoDienThoai, Email, NgayDat, KhungGio, SoKhach, GhiChu, TienCoc)
            VALUES (@p_MaNguoiDung, @p_MaBan, @p_TenKhach, @p_SoDienThoai, @p_Email, @p_NgayDat, @p_KhungGio, @p_SoKhach, @p_GhiChu, @v_TienCoc);

            SELECT SCOPE_IDENTITY() AS MaDatMoi;
        COMMIT TRANSACTION;
    END TRY
    BEGIN CATCH
        IF @@TRANCOUNT > 0 ROLLBACK TRANSACTION;
        THROW;
    END CATCH
END;
GO

-- DỮ LIỆU MẪU (SEED DATA)
INSERT INTO NguoiDung (HoTen, Email, MatKhauHash, VaiTro, DongYDuLieu) VALUES
(N'Quản trị viên Mộc Nhiên', 'admin@mocnhiendining.vn', '$2b$10$hashedpasswordadmin000000000000', N'Admin', 1),
(N'Lễ tân Minh Anh', 'letan@mocnhiendining.vn', '$2b$10$hashedpasswordletan000000000000', N'LeTan', 1),
(N'Bếp trưởng Hoàng Nam', 'bep@mocnhiendining.vn', '$2b$10$hashedpasswordbep00000000000000', N'Bep', 1),
(N'Lê Hồng Phương', 'phuong.khachhang@gmail.com', '$2b$10$hashedpasswordkhach000000000000', N'KhachHang', 1);

INSERT INTO BanAn (MaBan, TenBan, KhuVuc, SucChua, TienCocBan) VALUES
('B01', N'Bàn Sảnh 01', N'SanhChinh', 2, 0),
('B02', N'Bàn Sảnh 02', N'SanhChinh', 2, 0),
('B03', N'Bàn Sảnh 03', N'SanhChinh', 4, 0),
('B04', N'Bàn Sảnh 04', N'SanhChinh', 4, 0),
('B05', N'Bàn Sảnh 05', N'SanhChinh', 6, 100000),
('B06', N'Bàn Sảnh 06', N'SanhChinh', 6, 100000),
('SV01', N'Bàn Sân Vườn 01', N'SanVuon', 4, 0),
('SV02', N'Bàn Sân Vườn 02', N'SanVuon', 4, 0),
('SV03', N'Bàn Sân Vườn 03', N'SanVuon', 6, 100000),
('SV04', N'Bàn Sân Vườn 04', N'SanVuon', 8, 200000),
('VIP01', N'Phòng VIP Sen Hồng', N'PhongVIP', 8, 300000),
('VIP02', N'Phòng VIP Trúc Xanh', N'PhongVIP', 10, 500000),
('VIP03', N'Phòng VIP Mộc Nhiên', N'PhongVIP', 12, 500000),
('VIP04', N'Phòng VIP Gia Đình', N'PhongVIP', 6, 200000);

INSERT INTO DanhMuc (TenDanhMuc) VALUES
(N'Khai vị & Gỏi'),
(N'Món chính Hải sản'),
(N'Món chính Thịt & Gia cầm'),
(N'Món Chay thanh đạm'),
(N'Lẩu đặc trưng'),
(N'Cơm & Mì'),
(N'Tráng miệng'),
(N'Thức uống');

INSERT INTO MonAn (MaDanhMuc, TenMon, Gia, ConPhucVu) VALUES
(1, N'Gỏi củ hủ dừa tôm thịt', 145000, 1),
(1, N'Chả giò hải sản Mộc Nhiên', 125000, 1),
(2, N'Tôm sú nướng muối ớt xanh', 260000, 1),
(2, N'Cá chẽm hấp xì dầu Hồng Kông', 320000, 1),
(3, N'Gà ta hấp lá chanh nguyên con', 350000, 1),
(3, N'Bò lúc lắc khoai tây chiên', 210000, 1),
(4, N'Đậu hũ non sốt nấm đông cô (Chay)', 115000, 1),
(4, N'Nấm đùi gà kho tộ (Chay)', 120000, 1),
(5, N'Lẩu cua đồng hải sản', 450000, 1),
(6, N'Cơm chiên cá mặn gà xé', 135000, 1),
(7, N'Chè hạt sen long nhãn', 55000, 1),
(8, N'Trà vải hoa hồng', 49000, 1);

INSERT INTO DatBan (MaNguoiDung, MaBan, TenKhach, SoDienThoai, Email, NgayDat, KhungGio, SoKhach, GhiChu, TienCoc, DaCoc, PhuongThuc, TrangThai) VALUES
(4, 'B03', N'Lê Hồng Phương', '0901234567', 'phuong.khachhang@gmail.com', '2026-12-15', '19:00', 4, N'Có 1 bé nhỏ, cần ghế trẻ em', 0, 0, N'ChuaThanhToan', N'DaXacNhan'),
(NULL, 'VIP01', N'Nguyễn Minh Tuấn', '0912345678', 'tuan.nguyen@gmail.com', '2026-12-16', '18:30', 8, N'Đặt tiệc sinh nhật, không hành', 300000, 1, N'VNPay_Sandbox', N'DaXacNhan');

INSERT INTO ChiTietDatMon (MaDat, MaMon, SoLuong, DonGia) VALUES
(1, 1, 1, 145000),
(1, 5, 1, 350000),
(2, 3, 2, 260000),
(2, 9, 1, 450000);
GO