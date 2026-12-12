# Tổng Hợp Quản Lý Dự Án — QL09-W (Mộc Nhiên Dining)

- **Mã đề tài:** `QL09-W` — Nhóm 2 (Lớp FG)
- **Tên hệ thống:** Website đặt bàn và đặt món trước cho nhà hàng tích hợp Chatbot AI (**Mộc Nhiên Dining**)
- **Giảng viên hướng dẫn / Sponsor:** ThS. Nguyễn Hữu Trung (`nhtrung0911@gmail.com`)
- **Jira Board:** [QL09-W — Mộc Nhiên Dining (Nhóm 2)](https://vle596365.atlassian.net/jira/software/projects/KAN/boards/1)
- **GitHub Repository:** [lehongphuong028-pixel/QL09-W](https://github.com/lehongphuong028-pixel/QL09-W)
- **Ngân sách tiền mặt:** 0 VNĐ (chi phí ước tính theo ngày công: 140 man-days)
- **Hạn nộp LMS (Báo cáo giữa kỳ 4 chương):** `13/12/2026`

---

## 1. Phạm vi & Yêu cầu (`YC01–YC10`, `PF01–PF05`)

- **Yêu cầu chức năng (`YC01–YC10` — MoSCoW):** Quản lý thực đơn & combo, sơ đồ bàn trực quan & đặt bàn theo khung giờ/số khách, chống trùng bàn, đặt món trước (Pre-order), đặt cọc giảm no-show, quản lý đặt chỗ & bếp, báo cáo thống kê, đặt tiệc/sự kiện, đánh giá nhà hàng và Chatbot AI thao tác nghiệp vụ qua API (Tool Calling).
- **Yêu cầu phi chức năng (`PF01–PF05`):** Hiệu năng phản hồi, bảo mật & phân quyền, tương thích đa thiết bị (Responsive), độ tin cậy dữ liệu & trải nghiệm sử dụng.
- **Sản phẩm bàn giao:** 12 sản phẩm quản lý dự án (PM deliverables) và 10 sản phẩm phần mềm (Product deliverables).

---

## 2. Các Mốc Quan Trọng (`M1–M7`)

| Mốc | Ngày mục tiêu | Ý nghĩa |
| :-: | :-: | :--- |
| **M1** | `17/11/2026` | Khởi động dự án (`QL09-W`) |
| **M2** | `23/11/2026` | Hoàn tất khảo sát & thu thập yêu cầu |
| **M3** | `30/11/2026` | Hoàn tất phân tích đặc tả & thiết kế kiến trúc |
| **M4** | `07/12/2026` | Hoàn tất thiết kế UI/UX & khởi tạo hạ tầng Dev |
| **M5** | `21/12/2026` | Hoàn thành phần lớn các module Frontend/Backend |
| **M6** | `04/01/2027` | Hoàn tất kiểm thử QA/QC & tài liệu sản phẩm |
| **M7** | `11/01/2027` | Triển khai truyền thông & chuẩn bị nghiệm thu Go-live |

---

## 3. Lộ trình 08 Sprint

| Sprint | Thời gian | Trọng tâm WBS |
| :-: | :-: | :--- |
| **Sprint 1** | `17/11/2026 – 23/11/2026` | Giai đoạn `1.0` — Khởi động dự án, lập kế hoạch & khảo sát yêu cầu (`1.1.1` – `1.2.5`) |
| **Sprint 2** | `24/11/2026 – 30/11/2026` | Chốt phạm vi (`1.2.6`), SRS/Use Case/Class/DFD (`2.1.x`), Kiến trúc & Trang chủ (`2.2.1`, `2.3.1`) |
| **Sprint 3** | `01/12/2026 – 07/12/2026` | Hoàn tất ERD/DB/Prompt & UI/UX (`2.2.2`–`2.3.4`), Khởi tạo Git & môi trường Dev (`3.1.1`) |
| **Sprint 4** | `08/12/2026 – 14/12/2026` | Hạ tầng & API/Sandbox (`3.1.2`, `3.1.3`), CSDL (`4.1.x`), UI Trang chủ & Sơ đồ bàn (`4.2.1`, `4.2.2`), API phân quyền (`4.3.1`) |
| **Sprint 5** | `15/12/2026 – 21/12/2026` | Thực đơn & Pre-order (`4.2.3`, `4.3.3`), Đặt bàn chống trùng (`4.3.2`), Thanh toán (`4.3.4`), Chatbot AI (`4.3.5`) |
| **Sprint 6** | `22/12/2026 – 28/12/2026` | Dashboard & Widget AI (`4.2.4`), Thống kê (`4.3.6`), Tài liệu & Test Cases (`5.1.1`, `5.2.1`) |
| **Sprint 7** | `29/12/2026 – 04/01/2027` | Tài liệu kỹ thuật (`5.1.2`) & Kiểm thử toàn diện, sửa lỗi hồi quy (`5.2.2` – `5.2.5`) |
| **Sprint 8** | `05/01/2027 – 15/01/2027` | Giai đoạn `6.0` — Triển khai Production, đào tạo, bảo trì & nghiệm thu (`6.1.x` – `6.4.x`) |

---

## 4. Báo cáo Tiến độ & EVM (Tính đến ngày `10/12/2026`)

- **Trạng thái WBS:** Giai đoạn `1.0`, `2.0`, `3.0` đã hoàn thành (`Done`); `25/27` công việc đúng tiến độ; `2` công việc nhóm `4.1` (`4.1.1`, `4.1.2`) bị chậm nhẹ do cấu hình môi trường; `4.2.1` đang thực hiện (`In Progress`).
- **Chỉ số Giá trị thu được (EVM):**
  - `BAC` (Tổng ngân sách kế hoạch): `53.560.000`
  - `PV` (Giá trị kế hoạch): `19.220.000`
  - `EV` (Giá trị thu được): `17.600.000`
  - `AC` (Chi phí thực tế): `20.000.000`
  - `CPI` (`EV / AC`): `0.88`
  - `SPI` (`EV / PV`): `0.916`
