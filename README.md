# Mộc Nhiên Dining — Website Đặt Bàn, Đặt Món Trước & Trợ Lý AI (QL09-W)

Hệ thống website đặt bàn và đặt món trước cho nhà hàng tích hợp Chatbot AI thao tác nghiệp vụ qua API (Tool Calling), mang thương hiệu **Mộc Nhiên Dining** (Quận 1, TP. Hồ Chí Minh) với phong cách ẩm thực đương đại ấm cúng, sang trọng.

## Đội ngũ thực hiện & Vị trí làm việc (Nhóm 2 — Lớp FG · Mã đề tài QL09-W)

| STT | Họ và tên | Email | Nhóm | Vai trò | Vị trí làm việc |
| :-: | :--- | :--- | :-: | :-: | :--- |
| 14 | **Lê Hồng Phương** | `lehongphuong028@gmail.com` | 2 · FG | **Nhóm trưởng** | Fullstack Developer, Developer (Tech Lead) |
| 13 | **Lê Hoàng Phong Vỹ** | `vle596365@gmail.com` | 2 · FG | Thành viên | Fullstack Developer, UI/UX Designer & Truyền thông |
| 16 | **Lê Việt Đức** | `vietducfounder2005@gmail.com` | 2 · FG | Thành viên | PM / Scrum Master, QA/QC – Tester |
| 07 | **Đoàn Trọng Nghĩa** | `zzkimazz123@gmail.com` | 2 · FG | Thành viên | Business Analyst / BA, QA/QC – Tester, Backend Developer |
| 08 | **Đoàn Văn Ái** | `aidoan2005az@gmail.com` | 2 · FG | Thành viên | Business Analyst / BA |

- Bảng **Atlassian Jira** trực tiếp của nhóm: https://vle596365.atlassian.net/jira/software/projects/KAN/boards
- Bản thiết kế giao diện **Figma**: [Mở thiết kế QL09-W](https://www.figma.com/design/RQRmXW7vPOBpNvVtm0kPrj/Untitled?node-id=0-1&t=a07dchU2Gy1X0sIi-0)

- Chi tiết ma trận trách nhiệm **RACI** & phân công: [`docs/TEAM_ROLES.md`](./docs/TEAM_ROLES.md)
- Tệp **Atlassian Jira Backlog CSV** (nhập trực tiếp lên Jira theo từng vị trí thành viên): [`docs/jira-backlog-import.csv`](./docs/jira-backlog-import.csv)
- Phân quyền mã nguồn GitHub: [`.github/CODEOWNERS`](../.github/CODEOWNERS)

## Tính năng đã hoàn thiện

### Chức năng MVP
1. **Thực đơn (Menu)**: 34 món ăn chia theo 8 nhóm, lọc nhanh theo danh mục, tìm theo tên/nguyên liệu, lọc `Món đặc trưng` và chọn số lượng đặt món trước trực tiếp.
2. **Đặt bàn theo khung giờ & số khách**: Thanh tìm kiếm nổi (Ngày, Khung giờ 11:30 – 21:30, Số khách) kiểm tra bàn trống theo thời gian thực.
3. **Sơ đồ bàn trực quan (Floor Plan SVG)**: Mặt bằng tầng trệt 14 bàn · 56 chỗ (6 bàn Sảnh chính, 5 bàn Sân vườn, 3 Phòng VIP) có lọc khu vực, trạng thái `Trống / Đang chọn / Đã đặt / Chưa đủ chỗ` và bảng `Concierge Preview`.
4. **Đặt món trước & Đặt cọc (Giảm No-show)**: Tính tiền cọc minh bạch (200.000₫ bàn thường / 500.000₫ Phòng VIP + 30% món đặt trước), thanh toán qua VietQR / MoMo / VNPay, đồng hồ giữ chỗ 15 phút và xuất Thẻ Xác Nhận kèm QR Check-in.
5. **Chống trùng bàn (Anti Double-Booking)**: API kiểm tra xung đột theo `(tableId, date, timeSlot)` và trả `409 TABLE_CONFLICT` khi phát hiện trùng bàn.
6. **Tra cứu đặt chỗ**: Nhập mã đặt chỗ & SĐT (có mã mẫu `MN-2841`) để xem vé QR, thanh toán cọc bổ sung, đổi giờ hoặc hủy đặt chỗ.
7. **Quản lý đặt chỗ & Bảng chuẩn bị bếp**: Xác nhận cọc, Check-in, Hoàn tất, đánh dấu No-show, đổi bàn chống trùng, tự động tổng hợp món đặt trước theo khung giờ cho bếp.
8. **Báo cáo & Thống kê**: KPI tổng lượt đặt, tiền cọc thu được, doanh thu đặt trước, tỷ lệ khách đến vs No-show, biểu đồ 7 ngày, phân bổ khu vực/khung giờ, top món bán chạy và xuất CSV.

### Chức năng mở rộng (Mức Tốt)
- **Đặt tiệc / Sự kiện**: 3 gói tiệc (Kỷ niệm, Doanh nghiệp, Bao trọn 56 chỗ) tự động dự toán chi phí & tiền cọc 30–40%, quản lý duyệt đơn trong trang Quản trị.
- **Đánh giá nhà hàng**: Tổng điểm trung bình, điểm thành phần (Món ăn / Không gian / Phục vụ), xác thực badge `Đã dùng bữa` theo mã đặt chỗ, lọc sao và gửi đánh giá mới.
- **Chatbot AI thao tác nghiệp vụ qua API (Tool Calling)**: Gọi trực tiếp các công cụ `check_table_availability`, `search_menu`, `create_reservation`, `lookup_reservation`, `cancel_reservation`, `get_event_packages`, `get_restaurant_info` — hiển thị rõ thẻ log API Tool Call trong khung chat và đồng bộ sơ đồ bàn tức thì. Hỗ trợ gắn `GEMINI_API_KEY` (tùy chọn) hoặc chạy ngay ở chế độ tích hợp sẵn không cần key.

## Hướng dẫn chạy dự án (Hỗ trợ cả 2 chế độ: Có Server & Không cần Server)

Ứng dụng tự động phát hiện trạng thái backend và hiển thị nút chuyển chế độ (**`● Server API`** / **`● Độc lập`**) ngay trên thanh tiêu đề.

> Mã nguồn nằm ngay tại thư mục gốc của repository:
>
> ```powershell
> git clone https://github.com/lehongphuong028-pixel/QL09-W.git
> cd QL09-W
> npm.cmd ci
> ```

### 1. Chạy có kết nối Server (Fullstack Express + SSE Realtime)
```powershell
# Chạy bản production trọn gói tại http://localhost:3001
npm.cmd start

# Hoặc build mới rồi chạy
npm.cmd run production

# Hoặc chạy chế độ phát triển (Vite :5173 + Express :3001)
npm.cmd run dev
```

### 2. Chạy không cần bật Server (Chế độ Độc lập trên trình duyệt / Static Hosting)
Khi không khởi động backend Express (hoặc deploy static lên GitHub Pages / Netlify / Live Server), ứng dụng tự động chuyển sang **Chế độ Độc lập** sử dụng `localStorage` — vẫn chạy đầy đủ 100% tính năng (sơ đồ 14 bàn chống trùng bàn, đặt cọc QR, Quản trị/Bếp/Báo cáo và Chatbot AI Tool Calling):
```powershell
# Mở web không cần bật server API (chỉ chạy Vite dev)
npm.cmd run web

# Hoặc mở bản đã build dist/ không cần server API
npm.cmd run preview
```

### 3. Kiểm thử tự động
```powershell
npm.cmd test
```

### 4. Nhập cơ sở dữ liệu vào Laragon

Khởi động MySQL trong Laragon, sau đó mở `database/database_moc_nhien_dining.sql` bằng HeidiSQL hoặc công cụ MySQL tương đương và chạy toàn bộ script. Script tạo database `moc_nhien_dining` cùng các bảng và dữ liệu mẫu.

Tài liệu SRS và UML/DFD đi kèm được lưu trong `docs/supplemental/`.

> Script dành cho database mới: nếu database đã có các bảng này, hãy sao lưu trước và không chạy lại vì lệnh tạo bảng không dùng `IF NOT EXISTS`. Backend hiện tại vẫn lưu dữ liệu ứng dụng trong `server/data/db.json`; nhập schema MySQL chưa tự chuyển backend sang MySQL.
