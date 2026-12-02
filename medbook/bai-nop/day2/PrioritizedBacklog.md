# Prioritized Backlog (MoSCoW) — MVP Scope & BR#4 Workaround

Tổng số: **14 User Stories đơn mục tiêu** — **7 Must Have (MVP)** · **4 Should Have** · **1 Could Have** · **2 Won't Have (Release 1)**.

| User Story | AI đề xuất | Human quyết định | Lý do đánh giá, điều chỉnh & Workaround |
|---|---|---|---|
| **US-01** | Must Have | Must Have | Điểm khởi đầu bắt buộc tạo dữ liệu danh sách chờ. |
| **US-02** | Must Have | Must Have | Thiết yếu để phát đề xuất slot trống ≤ 2 phút thay cho gọi điện thủ công (Q8, Q11). |
| **US-03** | Must Have | Must Have | Khép kín vòng lặp lấp đầy slot tự động (chấp nhận/từ chối/timeout 15 phút, hủy lịch cũ nguyên tử). |
| **US-06** | Must Have | Must Have | Giải quyết pain point lớn nhất của nhân viên: tự động lọc & xếp hạng ứng viên (Q1, Q5). |
| **US-07** | Should Have | **Must Have (Điều chỉnh)** | Thực tế nhiều bệnh nhân lớn tuổi đăng ký qua quầy/điện thoại; cần có trong MVP để bảo đảm công bằng. |
| **US-08** | Should Have | **Must Have (Điều chỉnh)** | Quy tắc Q1 ưu tiên theo mức độ khẩn cấp; cần nhân viên gán nhãn `medium/high` để Q1 vận hành thực tế. |
| **US-10** | Must Have | Must Have | Duy trì xác nhận lịch (`booked → confirmed`) theo BR#10, tái sử dụng `POST /appointments/:id/confirm`. |
| **US-04** | Should Have | Should Have | Tăng minh bạch cho bệnh nhân, không chặn luồng cốt lõi Release 1. |
| **US-05** | Should Have | Should Have | Giúp giữ danh sách chờ sạch; trong MVP bệnh nhân có thể chọn "Từ chối" hoặc nhờ nhân viên hủy. |
| **US-09** | Should Have | Should Have | Giám sát offer/lỗi gửi; trong MVP ghi log và cảnh báo tối thiểu cho `staff`. |
| **US-12** | Should Have | **Should Have (Kèm Workaround BR#4)** | **Quy trình thay thế bắt buộc trong MVP để không vi phạm BR#4:** Ngay sau khi nhân viên xác nhận lịch (`US-10`), nhân viên gửi thông báo trực tiếp cho bác sĩ qua kênh nội bộ/điện thoại hiện hành; tự động hóa qua email/SMS triển khai ở đợt kế tiếp. |
| **US-11** | Could Have | Could Have | Xử lý hàng loạt khi bác sĩ đổi lịch phức tạp; trong MVP tạm dùng `PUT /slots/:id` kết hợp `US-07/US-08`. |
| **US-13** | Won't Have | Won't Have | Cần vai trò Admin (Q2); Release 1 dùng cấu hình tham số tĩnh (15/5 phút, tối đa 3 lần từ chối). |
| **US-14** | Won't Have | Won't Have | Báo cáo BI lùi sang Release 2; Release 1 trích xuất KPI định kỳ từ PostgreSQL. |
