-- ============================================================================
-- CƠ SỞ DỮ LIỆU HỆ THỐNG ĐẶT BÀN & ĐẶT MÓN TRƯỚC - NHÀ HÀNG MỘC NHIÊN DINING
-- Dự án: QL09-W (Nhóm 2 - HUTECH)
-- Tương thích: MySQL 8.0+ / MariaDB / PostgreSQL (chỉnh nhẹ AUTO_INCREMENT -> SERIAL)
-- ============================================================================

CREATE DATABASE IF NOT EXISTS moc_nhien_dining CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE moc_nhien_dining;

-- 1. Bảng NguoiDung
CREATE TABLE NguoiDung (
    MaNguoiDung INT AUTO_INCREMENT PRIMARY KEY,
    HoTen VARCHAR(100) NOT NULL,
    Email VARCHAR(150) NOT NULL UNIQUE,
    MatKhauHash VARCHAR(255) NOT NULL,
    VaiTro ENUM('KhachHang', 'LeTan', 'Bep', 'Admin') NOT NULL DEFAULT 'KhachHang',
    DongYDuLieu BOOLEAN NOT NULL DEFAULT TRUE COMMENT 'Tuân thủ Luật 91/2025/QH15',
    NgayTao DATETIME DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- 2. Bảng BanAn (14 bàn theo thiết kế UI/UX mục 5.1)
CREATE TABLE BanAn (
    MaBan VARCHAR(10) PRIMARY KEY,
    TenBan VARCHAR(50) NOT NULL,
    KhuVuc ENUM('SanhChinh', 'SanVuon', 'PhongVIP') NOT NULL,
    SucChua INT NOT NULL CHECK (SucChua > 0),
    TienCocBan DECIMAL(12, 0) NOT NULL DEFAULT 0
) ENGINE=InnoDB;

-- 3. Bảng DanhMuc
CREATE TABLE DanhMuc (
    MaDanhMuc INT AUTO_INCREMENT PRIMARY KEY,
    TenDanhMuc VARCHAR(100) NOT NULL UNIQUE
) ENGINE=InnoDB;

-- 4. Bảng MonAn
CREATE TABLE MonAn (
    MaMon INT AUTO_INCREMENT PRIMARY KEY,
    MaDanhMuc INT NOT NULL,
    TenMon VARCHAR(150) NOT NULL,
    Gia DECIMAL(12, 0) NOT NULL CHECK (Gia >= 0),
    ConPhucVu BOOLEAN NOT NULL DEFAULT TRUE,
    CONSTRAINT fk_monan_danhmuc FOREIGN KEY (MaDanhMuc) REFERENCES DanhMuc(MaDanhMuc) ON DELETE RESTRICT
) ENGINE=InnoDB;

-- 5. Bảng DatBan (Kèm ràng buộc chống trùng bàn 0% Double-Booking)
CREATE TABLE DatBan (
    MaDat INT AUTO_INCREMENT PRIMARY KEY,
    MaNguoiDung INT NULL,
    MaBan VARCHAR(10) NOT NULL,
    TenKhach VARCHAR(100) NOT NULL,
    SoDienThoai VARCHAR(15) NOT NULL,
    Email VARCHAR(150) NOT NULL,
    NgayDat DATE NOT NULL,
    KhungGio VARCHAR(20) NOT NULL COMMENT 'VD: 11:00, 12:30, 18:00, 19:30',
    SoKhach INT NOT NULL CHECK (SoKhach > 0),
    GhiChu TEXT NULL,
    TienCoc DECIMAL(12, 0) NOT NULL DEFAULT 0,
    DaCoc BOOLEAN NOT NULL DEFAULT FALSE,
    PhuongThuc ENUM('ChuaThanhToan', 'VNPay_Sandbox', 'MoMo_Sandbox', 'TienMat') DEFAULT 'ChuaThanhToan',
    TrangThai ENUM('ChoXacNhan', 'DaXacNhan', 'DaNhanBan', 'HoanThanh', 'Huy', 'NoShow') NOT NULL DEFAULT 'ChoXacNhan',
    -- Cột sinh tự động để khóa duy nhất bàn đang hoạt động (cho phép đặt lại nếu đơn trước đã Hủy/NoShow/HoanThanh)
    KhoaChongTrung VARCHAR(50) GENERATED ALWAYS AS (
        CASE
            WHEN TrangThai IN ('ChoXacNhan', 'DaXacNhan', 'DaNhanBan')
            THEN CONCAT(MaBan, '_', NgayDat, '_', KhungGio)
            ELSE NULL
        END
    ) STORED,
    NgayTao DATETIME DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_chong_trung_ban UNIQUE (KhoaChongTrung),
    CONSTRAINT fk_datban_nguoidung FOREIGN KEY (MaNguoiDung) REFERENCES NguoiDung(MaNguoiDung) ON DELETE SET NULL,
    CONSTRAINT fk_datban_banan FOREIGN KEY (MaBan) REFERENCES BanAn(MaBan) ON DELETE RESTRICT
) ENGINE=InnoDB;

-- 6. Bảng ChiTietDatMon (Món đặt trước - Pre-order)
CREATE TABLE ChiTietDatMon (
    MaDat INT NOT NULL,
    MaMon INT NOT NULL,
    SoLuong INT NOT NULL CHECK (SoLuong > 0),
    DonGia DECIMAL(12, 0) NOT NULL CHECK (DonGia >= 0),
    PRIMARY KEY (MaDat, MaMon),
    CONSTRAINT fk_ctdm_datban FOREIGN KEY (MaDat) REFERENCES DatBan(MaDat) ON DELETE CASCADE,
    CONSTRAINT fk_ctdm_monan FOREIGN KEY (MaMon) REFERENCES MonAn(MaMon) ON DELETE RESTRICT
) ENGINE=InnoDB;

-- 7. Bảng DanhGia
CREATE TABLE DanhGia (
    MaDanhGia INT AUTO_INCREMENT PRIMARY KEY,
    MaDat INT NOT NULL UNIQUE,
    TenKhach VARCHAR(100) NOT NULL,
    SoSao INT NOT NULL CHECK (SoSao BETWEEN 1 AND 5),
    NoiDung TEXT NULL,
    NgayTao DATETIME DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_danhgia_datban FOREIGN KEY (MaDat) REFERENCES DatBan(MaDat) ON DELETE CASCADE
) ENGINE=InnoDB;

-- 8. Bảng DatTiec
CREATE TABLE DatTiec (
    MaTiec INT AUTO_INCREMENT PRIMARY KEY,
    TenKhach VARCHAR(100) NOT NULL,
    SoDienThoai VARCHAR(15) NOT NULL,
    GoiTiec VARCHAR(100) NOT NULL,
    NgayDat DATE NOT NULL,
    KhungGio VARCHAR(20) NOT NULL,
    SoKhach INT NOT NULL CHECK (SoKhach >= 10),
    TongDuToan DECIMAL(14, 0) NOT NULL DEFAULT 0,
    TienCoc DECIMAL(14, 0) NOT NULL DEFAULT 0,
    TrangThai ENUM('ChoTuVan', 'DaChot', 'HoanThanh', 'Huy') NOT NULL DEFAULT 'ChoTuVan'
) ENGINE=InnoDB;

-- ============================================================================
-- STORED PROCEDURE: ĐẶT BÀN AN TOÀN CHỐNG TRÙNG LỊCH (TRANSACTION)
-- ============================================================================
DELIMITER //
CREATE PROCEDURE sp_TaoDonDatBan(
    IN p_MaNguoiDung INT,
    IN p_MaBan VARCHAR(10),
    IN p_TenKhach VARCHAR(100),
    IN p_SoDienThoai VARCHAR(15),
    IN p_Email VARCHAR(150),
    IN p_NgayDat DATE,
    IN p_KhungGio VARCHAR(20),
    IN p_SoKhach INT,
    IN p_GhiChu TEXT
)
BEGIN
    DECLARE v_SucChua INT;
    DECLARE v_TienCoc DECIMAL(12,0);
    DECLARE EXIT HANDLER FOR SQLEXCEPTION
    BEGIN
        ROLLBACK;
        RESIGNAL;
    END;

    START TRANSACTION;
        -- Khóa dòng bàn ăn để kiểm tra sức chứa
        SELECT SucChua, TienCocBan INTO v_SucChua, v_TienCoc
        FROM BanAn WHERE MaBan = p_MaBan FOR UPDATE;

        IF v_SucChua IS NULL THEN
            SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Mã bàn không tồn tại.';
        END IF;

        IF p_SoKhach > v_SucChua THEN
            SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Số khách vượt quá sức chứa của bàn.';
        END IF;

        -- Thêm đơn (nếu trùng bàn + ngày + giờ, constraint uq_chong_trung_ban sẽ tự động chặn)
        INSERT INTO DatBan (MaNguoiDung, MaBan, TenKhach, SoDienThoai, Email, NgayDat, KhungGio, SoKhach, GhiChu, TienCoc)
        VALUES (p_MaNguoiDung, p_MaBan, p_TenKhach, p_SoDienThoai, p_Email, p_NgayDat, p_KhungGio, p_SoKhach, p_GhiChu, v_TienCoc);

        SELECT LAST_INSERT_ID() AS MaDatMoi;
    COMMIT;
END //
DELIMITER ;

-- ============================================================================
-- DỮ LIỆU MẪU (SEED DATA) - NHÀ HÀNG MỘC NHIÊN DINING
-- ============================================================================
INSERT INTO NguoiDung (HoTen, Email, MatKhauHash, VaiTro, DongYDuLieu) VALUES
('Quản trị viên Mộc Nhiên', 'admin@mocnhiendining.vn', '$2b$10$hashedpasswordadmin000000000000', 'Admin', TRUE),
('Lễ tân Minh Anh', 'letan@mocnhiendining.vn', '$2b$10$hashedpasswordletan000000000000', 'LeTan', TRUE),
('Bếp trưởng Hoàng Nam', 'bep@mocnhiendining.vn', '$2b$10$hashedpasswordbep00000000000000', 'Bep', TRUE),
('Lê Hồng Phương', 'phuong.khachhang@gmail.com', '$2b$10$hashedpasswordkhach000000000000', 'KhachHang', TRUE);

-- 14 Bàn ăn (Khớp mục 5.1)
INSERT INTO BanAn (MaBan, TenBan, KhuVuc, SucChua, TienCocBan) VALUES
('B01', 'Bàn Sảnh 01', 'SanhChinh', 2, 0),
('B02', 'Bàn Sảnh 02', 'SanhChinh', 2, 0),
('B03', 'Bàn Sảnh 03', 'SanhChinh', 4, 0),
('B04', 'Bàn Sảnh 04', 'SanhChinh', 4, 0),
('B05', 'Bàn Sảnh 05', 'SanhChinh', 6, 100000),
('B06', 'Bàn Sảnh 06', 'SanhChinh', 6, 100000),
('SV01', 'Bàn Sân Vườn 01', 'SanVuon', 4, 0),
('SV02', 'Bàn Sân Vườn 02', 'SanVuon', 4, 0),
('SV03', 'Bàn Sân Vườn 03', 'SanVuon', 6, 100000),
('SV04', 'Bàn Sân Vườn 04', 'SanVuon', 8, 200000),
('VIP01', 'Phòng VIP Sen Hồng', 'PhongVIP', 8, 300000),
('VIP02', 'Phòng VIP Trúc Xanh', 'PhongVIP', 10, 500000),
('VIP03', 'Phòng VIP Mộc Nhiên', 'PhongVIP', 12, 500000),
('VIP04', 'Phòng VIP Gia Đình', 'PhongVIP', 6, 200000);

-- 8 Danh mục thực đơn (Khớp mục 5.1)
INSERT INTO DanhMuc (TenDanhMuc) VALUES
('Khai vị & Gỏi'),
('Món chính Hải sản'),
('Món chính Thịt & Gia cầm'),
('Món Chay thanh đạm'),
('Lẩu đặc trưng'),
('Cơm & Mì'),
('Tráng miệng'),
('Thức uống');

-- Món ăn mẫu
INSERT INTO MonAn (MaDanhMuc, TenMon, Gia, ConPhucVu) VALUES
(1, 'Gỏi củ hủ dừa tôm thịt', 145000, TRUE),
(1, 'Chả giò hải sản Mộc Nhiên', 125000, TRUE),
(2, 'Tôm sú nướng muối ớt xanh', 260000, TRUE),
(2, 'Cá chẽm hấp xì dầu Hồng Kông', 320000, TRUE),
(3, 'Gà ta hấp lá chanh nguyên con', 350000, TRUE),
(3, 'Bò lúc lắc khoai tây chiên', 210000, TRUE),
(4, 'Đậu hũ non sốt nấm đông cô (Chay)', 115000, TRUE),
(4, 'Nấm đùi gà kho tộ (Chay)', 120000, TRUE),
(5, 'Lẩu cua đồng hải sản', 450000, TRUE),
(6, 'Cơm chiên cá mặn gà xé', 135000, TRUE),
(7, 'Chè hạt sen long nhãn', 55000, TRUE),
(8, 'Trà vải hoa hồng', 49000, TRUE);

-- Đơn đặt bàn mẫu & món đặt trước
INSERT INTO DatBan (MaNguoiDung, MaBan, TenKhach, SoDienThoai, Email, NgayDat, KhungGio, SoKhach, GhiChu, TienCoc, DaCoc, PhuongThuc, TrangThai) VALUES
(4, 'B03', 'Lê Hồng Phương', '0901234567', 'phuong.khachhang@gmail.com', '2026-12-15', '19:00', 4, 'Có 1 bé nhỏ, cần ghế trẻ em', 0, FALSE, 'ChuaThanhToan', 'DaXacNhan'),
(NULL, 'VIP01', 'Nguyễn Minh Tuấn', '0912345678', 'tuan.nguyen@gmail.com', '2026-12-16', '18:30', 8, 'Đặt tiệc sinh nhật, không hành', 300000, TRUE, 'VNPay_Sandbox', 'DaXacNhan');

INSERT INTO ChiTietDatMon (MaDat, MaMon, SoLuong, DonGia) VALUES
(1, 1, 1, 145000),
(1, 5, 1, 350000),
(2, 3, 2, 260000),
(2, 9, 1, 450000);
