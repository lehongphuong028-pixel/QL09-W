# TÀI LIỆU MÔ HÌNH HÓA HỆ THỐNG (UML & DFD) - DỰ ÁN QL09-W

## 1. Sơ đồ lớp (Class Diagram - Mermaid)
```mermaid
classDiagram
    class NguoiDung {
        +int MaNguoiDung
        +string HoTen
        +string Email
        +string MatKhauHash
        +string VaiTro
        +bool DongYDuLieu
        +dangKy()
        +dangNhap()
    }
    class BanAn {
        +string MaBan
        +string TenBan
        +string KhuVuc
        +int SucChua
        +decimal TienCocBan
        +kiemTraTrong(ngay, khungGio)
    }
    class DatBan {
        +int MaDat
        +string TenKhach
        +string SoDienThoai
        +string Email
        +date NgayDat
        +string KhungGio
        +int SoKhach
        +string GhiChu
        +decimal TienCoc
        +string TrangThai
        +taoDon()
        +huyDon()
        +capNhatTrangThai()
    }
    class DanhMuc {
        +int MaDanhMuc
        +string TenDanhMuc
    }
    class MonAn {
        +int MaMon
        +string TenMon
        +decimal Gia
        +bool ConPhucVu
    }
    class ChiTietDatMon {
        +int SoLuong
        +decimal DonGia
        +tinhThanhTien()
    }
    class DanhGia {
        +int MaDanhGia
        +int SoSao
        +string NoiDung
    }

    NguoiDung "0..1" --> "*" DatBan : đặt
    BanAn "1" --> "*" DatBan : được đặt
    DanhMuc "1" --> "*" MonAn : chứa
    DatBan "1" *-- "*" ChiTietDatMon : gồm
    MonAn "1" --> "*" ChiTietDatMon : thuộc
    DatBan "1" --> "0..1" DanhGia : có
```

## 2. Sơ đồ luồng dữ liệu (DFD Mức 0 & Mức 1)
- **Tác nhân ngoài:** Khách hàng, Lễ tân, Bộ phận Bếp, Quản lý (Admin), Dịch vụ LLM API (Gemini/OpenAI), Dịch vụ Email (SMTP).
- **Kho dữ liệu (Data Stores):**
  - `D1: NguoiDung` (Tài khoản & phân quyền)
  - `D2: BanAn` (Sơ đồ 14 bàn)
  - `D3: ThucDon` (DanhMuc & MonAn)
  - `D4: DatBan` (Đơn đặt bàn & ChiTietDatMon)
- **Các tiến trình chính (Processes):**
  - `1.0 Quản lý tài khoản & phân quyền`: Nhận thông tin đăng nhập -> Kiểm tra `D1` -> Trả về JWT Token.
  - `2.0 Tra cứu bàn trống & Đặt bàn`: Nhận (Ngày, Giờ, Số khách) -> Đối chiếu `D2` và `D4` -> Khóa bàn & ghi đơn vào `D4` -> Gửi thông báo qua Email Service.
  - `3.0 Đặt món trước & Điều phối bếp`: Nhận danh sách món -> Lưu `D4` -> Xuất phiếu chuẩn bị món cho Bộ phận Bếp.
  - `4.0 Tư vấn & Đặt bàn qua Chatbot AI`: Nhận câu hỏi từ Khách -> Ẩn danh PII -> Gửi LLM API kèm dữ liệu `D2`, `D3` -> Thực thi Tool Calling tạo đơn vào `D4`.
  - `5.0 Thống kê & Báo cáo`: Tổng hợp dữ liệu từ `D4` -> Xuất Dashboard & file Excel cho Quản lý.
