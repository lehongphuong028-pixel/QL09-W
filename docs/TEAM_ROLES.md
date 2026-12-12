# Phân Công Vị Trí Làm Việc & Ma Trận Trách Nhiệm (Nhóm 2 — FG · QL09-W)

**Đề tài:** `QL09-W` — Website đặt bàn và đặt món trước cho nhà hàng tích hợp Chatbot AI (**Mộc Nhiên Dining**)  
**Công cụ quản lý dự án:** GitHub · [Atlassian Jira (`KAN`)](https://vle596365.atlassian.net/jira/software/projects/KAN/boards/1) · MS Project · [Tổng hợp Scope, 08 Sprint & EVM](./PROJECT_SUMMARY.md)

---

## 1. Danh sách thành viên & Vị trí làm việc

| STT | Họ và tên | Email | Nhóm / Lớp | Vai trò quản trị | Vị trí làm việc | Phạm vi phụ trách chính |
| :-: | :--- | :--- | :-: | :-: | :--- | :--- |
| 14 | **Lê Hồng Phương** | `lehongphuong028@gmail.com` | 2 · FG | **Nhóm trưởng** | **Fullstack Developer, Developer (Tech Lead)** | Kiến trúc hệ thống, quản lý repo GitHub, tích hợp Frontend/Backend, triển khai CI/CD Vercel, Chatbot AI Tool Calling & review code |
| 13 | **Lê Hoàng Phong Vỹ** | `vle596365@gmail.com` | 2 · FG | Thành viên | **Fullstack Developer, UI/UX Designer & Truyền thông** | Thiết kế giao diện UI/UX (Mộc Nhiên Dining, logo, sơ đồ bàn SVG, animation, responsive), phát triển Frontend/Fullstack, tài liệu truyền thông & slide thuyết trình |
| 16 | **Lê Việt Đức** | `vietducfounder2005@gmail.com` | 2 · FG | Thành viên | **PM / Scrum Master, QA/QC – Tester** | Lập kế hoạch & điều phối Sprint trên **Atlassian Jira** và MS Project, theo dõi tiến độ D01–D27, kiểm thử tích hợp/chức năng (Test Plan, Bug Tracking, nghiệm thu) |
| 07 | **Đoàn Trọng Nghĩa** | `zzkimazz123@gmail.com` | 2 · FG | Thành viên | **Business Analyst / BA, QA/QC – Tester, Backend Developer** | Phân tích nghiệp vụ & quy trình chống trùng bàn/đặt cọc, phát triển REST API Express & lưu trữ dữ liệu (`server/`), viết kiểm thử tự động (`server/index.test.js`) |
| 08 | **Đoàn Văn Ái** | `aidoan2005az@gmail.com` | 2 · FG | Thành viên | **Business Analyst / BA** | Khảo sát bài toán thực tế nhà hàng, đặc tả yêu cầu MVP & Mức Tốt (SRS, Use Case, User Story trên Jira, chính sách đặt cọc giảm no-show, tài liệu báo cáo) |

---

## 2. Ma trận phân quyền RACI theo hạng mục

*(R: Thực hiện chính · A: Chịu trách nhiệm phê duyệt · C: Tham vấn · I: Nhận thông tin)*

| Hạng mục công việc | Lê Hồng Phương (Tech Lead) | Lê Hoàng Phong Vỹ (UI/UX & Fullstack) | Lê Việt Đức (PM & QA/QC) | Đoàn Trọng Nghĩa (BA, BE & QA) | Đoàn Văn Ái (BA) |
| :--- | :-: | :-: | :-: | :-: | :-: |
| Khảo sát nghiệp vụ, SRS, User Stories (Jira) | C | C | A | R | **R** |
| Lập kế hoạch dự án, Sprint Jira, MS Project (D01–D27) | C | I | **A / R** | C | C |
| Thiết kế nhận diện thương hiệu, Logo, UI/UX & Animation | C | **R** | A | I | C |
| Phát triển Frontend (Sơ đồ 14 bàn, Thực đơn, Đặt cọc, Admin) | **A / R** | **R** | I | C | I |
| Phát triển Backend API, Chống trùng bàn 409, SSE & Báo cáo | **A / R** | C | I | **R** | C |
| Tích hợp Chatbot AI Tool Calling (7 công cụ API) | **A / R** | C | I | R | C |
| Kiểm thử chức năng, Test tự động, Kiểm soát rủi ro (No-show / Trùng bàn) | C | C | **A / R** | **R** | C |
| Triển khai Vercel, Demo thực tế & Truyền thông báo cáo | **A / R** | **R** | A | I | C |

---

## 3. Hướng dẫn nhập Backlog lên Atlassian Jira

Tệp [`docs/jira-backlog-import.csv`](./jira-backlog-import.csv) đã chuẩn hóa đầy đủ các Epic và Task phân công theo đúng vị trí của từng thành viên:

1. Truy cập dự án trên **Atlassian Jira** (https://www.atlassian.com/software/jira).
2. Chọn **Project Settings → System → External System Import → CSV** (hoặc **Issues → Import issues from CSV**).
3. Tải tệp `docs/jira-backlog-import.csv` lên và ánh xạ các cột (`Issue Type`, `Summary`, `Description`, `Priority`, `Status`, `Assignee`, `Labels`, `Sprint`, `Story Points`).
4. Hoàn tất để đồng bộ toàn bộ bảng **Scrum/Kanban** của Nhóm 2 — `QL09-W`.
