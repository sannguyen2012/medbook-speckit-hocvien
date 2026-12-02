# Business Problem & Context — MedBook Dynamic Appointment Rescheduling & Waiting List Management

## 1. Current System Context (MedBook)
- **Database (6 PostgreSQL tables):** `patients`, `users` (`role: patient/staff`), `specializations`, `doctors`, `slots` (`status: available/booked`), `appointments` (`status: booked/confirmed/cancelled`, `type: in_person/online`).
- **Key DB Constraint:** Partial unique index `one_active_appointment_per_slot`.
- **Existing REST APIs (`/api`):**
  - Auth: `GET /demo-users`, `POST /demo-login`, `GET /me`
  - Doctors & Slots: `GET /specializations`, `GET /doctors`, `GET /doctors/:id/slots`, `GET /slots/available`, `GET /slots` (staff), `POST /slots` (staff), `PUT /slots/:id` (staff)
  - Appointments: `POST /appointments` (patient), `GET /my-appointments` (patient), `GET /appointments` (staff), `POST /appointments/:id/confirm` (staff), `POST /appointments/:id/cancel` (patient & staff)

## 2. Business Problem Canvas

| Mục | Nội dung |
|---|---|
| **Business Problem** | Trong giai đoạn cao điểm, lịch khám biến động thường xuyên do bệnh nhân hủy lịch, bác sĩ đổi lịch làm việc hoặc bệnh viện điều chỉnh kế hoạch. Quy trình rà soát danh sách chờ và gọi điện thủ công tốn thời gian, dẫn đến khung giờ khám bị bỏ trống dù vẫn còn bệnh nhân chờ. |
| **Pain Points** | - **Bệnh nhân:** Chờ khám lâu, khó tiếp cận slot mới trống, chất lượng dịch vụ thiếu ổn định.<br>- **Medical Staff:** Quá tải rà soát/gọi điện/cập nhật thủ công, dễ phát sinh sai sót.<br>- **Bác sĩ & Bệnh viện:** Lãng phí năng lực khám khi slot trống không kịp lấp đầy. |
| **Business Goal** | Xây dựng tính năng **Dynamic Appointment Rescheduling & Waiting List Management** để tự động xác định bệnh nhân phù hợp, đề xuất khung giờ phù hợp, giảm thời gian điều phối, tăng tỷ lệ sử dụng lịch khám và cải thiện trải nghiệm bệnh nhân. |
| **Stakeholders** | Patient (`patient`), Medical Staff (`staff`), Doctor (nhận thông báo lịch xác nhận theo BR#4), Ban vận hành / Admin (phê duyệt KPI, vai trò Admin ở Release 2 theo Q2). |
| **Expected Value** | Lấp đầy ≥ 70% slot hủy trong giờ cao điểm, phát đề xuất trong ≤ 2 phút, giảm ≥ 50% thời gian điều phối thủ công của nhân viên y tế. |
| **In Scope** | Quản lý danh sách chờ (tự đăng ký & tại quầy); gán mức độ khẩn cấp; tự động lọc, xếp hạng và phát đề xuất tuần tự kèm tạm giữ slot (`reserved`); tiếp nhận phản hồi (chấp nhận/từ chối/timeout); xác nhận lịch và hủy lịch cũ nguyên tử. |
| **Out of Scope (Release 1)** | Xác thực production, thanh toán, EMR, cổng đăng nhập bác sĩ (BR#12), vai trò Admin và báo cáo BI động (Release 2 theo Q2). |
| **Constraints** | Tuân thủ BR#1–BR#12 (kèm cập nhật có phạm vi BR#6 tại Q12), tương thích ngược với 6 bảng PostgreSQL, `one_active_appointment_per_slot` và 15 REST API hiện có. |
| **Success Criteria (KPI)** | Tỷ lệ lấp đầy slot hủy ≥ 70%; thời gian phát đề xuất ≤ 2 phút; giảm ≥ 50% thời gian điều phối thủ công (đã chốt tại Q11). |
