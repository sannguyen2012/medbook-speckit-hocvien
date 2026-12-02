# User Story Backlog — 14 Atomic User Stories

Nguyên tắc: Mỗi User Story chỉ mô tả **01 mục tiêu nghiệp vụ duy nhất**, độc lập về phát triển và kiểm thử.

| ID | Actor | User Story | Business Value | Quyết định liên quan |
|---|---|---|---|---|
| **US-01** | Patient | Là Bệnh nhân, tôi muốn đăng ký vào danh sách chờ cho bác sĩ hoặc chuyên khoa mong muốn khi chưa có slot trống, để có cơ hội được khám sớm khi phát sinh lịch hủy. | Tập trung hóa nhu cầu chờ khám vào hệ thống. | Q1, Q10 |
| **US-02** | Patient | Là Bệnh nhân trong danh sách chờ, tôi muốn nhận thông báo đề xuất khung giờ khám sớm nhất phù hợp khi có slot mới mở, để nắm bắt cơ hội khám mà không phải kiểm tra thủ công. | Rút ngắn thời gian tiếp cận slot trống ≤ 2 phút. | Q6, Q8, Q11 |
| **US-03** | Patient | Là Bệnh nhân nhận được đề xuất khung giờ khám, tôi muốn phản hồi chấp nhận hoặc từ chối đề xuất trong thời hạn quy định, để giữ suất khám nhanh chóng hoặc nhường người kế tiếp. | Loại bỏ gọi điện xác nhận thủ công, tăng tỷ lệ lấp đầy. | Q3, Q4, Q7, Q9, Q12 |
| **US-04** | Patient | Là Bệnh nhân, tôi muốn xem trạng thái yêu cầu chờ của chính mình trên hệ thống, để nắm rõ tiến trình xử lý mà vẫn bảo đảm quyền riêng tư. | Tăng tính minh bạch và trải nghiệm người bệnh. | Q10 |
| **US-05** | Patient | Là Bệnh nhân, tôi muốn hủy đăng ký danh sách chờ của chính mình khi không còn nhu cầu, để tránh nhận thông báo đề xuất không cần thiết. | Giữ danh sách chờ sạch, giảm tỷ lệ từ chối/timeout. | BR#9 |
| **US-06** | Medical Staff | Là Nhân viên y tế, tôi muốn xem danh sách bệnh nhân phù hợp do hệ thống tự động lọc và xếp hạng mỗi khi có slot trống, để không phải rà soát và so sánh thủ công. | Giảm ≥ 50% thời gian điều phối và sai sót giờ cao điểm. | Q1, Q5 |
| **US-07** | Medical Staff | Là Nhân viên y tế, tôi muốn thêm bệnh nhân đăng ký qua quầy hoặc điện thoại vào danh sách chờ, để bệnh nhân không dùng ứng dụng vẫn được điều phối công bằng. | Bảo đảm độ phủ dữ liệu chờ cho mọi nhóm bệnh nhân. | Q1, Q10 |
| **US-08** | Medical Staff | Là Nhân viên y tế, tôi muốn cập nhật mức độ khẩn cấp (`normal/medium/high`) cho hồ sơ chờ, để ca bệnh gấp được ưu tiên đúng quy tắc chuyên môn. | Điều kiện thực thi tiêu chí ưu tiên khẩn cấp (Q1). | Q1, Q10 |
| **US-09** | Medical Staff | Là Nhân viên y tế, tôi muốn theo dõi trạng thái các đề xuất đã phát (pending/accepted/declined/expired/delivery_failed), để kịp thời xử lý khi kênh thông báo lỗi. | Tránh bỏ sót slot trống khi phát sinh lỗi thông báo. | Q4, Q8 |
| **US-10** | Medical Staff | Là Nhân viên y tế, tôi muốn xác nhận lịch khám (`booked → confirmed`) được tạo từ đề xuất đổi lịch, để hoàn tất điều phối theo quy trình kiểm soát. | Tuân thủ BR#10, tái sử dụng `POST /appointments/:id/confirm`. | Q3, BR#10 |
| **US-11** | Medical Staff | Là Nhân viên y tế, tôi muốn ghi nhận sự kiện bác sĩ thay đổi lịch làm việc để hệ thống tự động đưa bệnh nhân bị ảnh hưởng vào danh sách chờ mức `high`, để sắp xếp lại lịch kịp thời. | Xử lý biến động lịch từ phía bác sĩ và bệnh viện. | Q9 |
| **US-12** | Doctor | Là Bác sĩ, tôi muốn nhận thông báo tự động qua email/SMS khi lịch khám mới từ danh sách chờ của mình được xác nhận (`confirmed`), để kịp chuẩn bị khám không cần đăng nhập. | Tự động hóa tuân thủ BR#4. | Q2, Q8, BR#4 |
| **US-13** | System Administrator | Là Quản trị viên, tôi muốn cấu hình tham số điều phối (timeout 15/5 phút, số lần từ chối tối đa) trên giao diện quản trị, để linh hoạt điều chỉnh theo mùa cao điểm. | Tăng tính linh hoạt vận hành dài hạn. | Q2, Q4 |
| **US-14** | System Administrator | Là Quản trị viên, tôi muốn xem báo cáo thống kê tỷ lệ lấp đầy slot hủy và thời gian điều phối trung bình, để đánh giá mức độ đạt KPI. | Đo lường định lượng KPI (Q11). | Q2, Q11 |
