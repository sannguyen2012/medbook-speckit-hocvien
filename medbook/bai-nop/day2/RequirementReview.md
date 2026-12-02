# Requirement Review & Gap Analysis Report

Tất cả 10 vấn đề (4 High, 6 Medium) — bao gồm cam kết KPI (`R-08`) và SLA/Audit Log (`R-09`) — đều yêu cầu Stakeholder/Human phê duyệt (`☑`) và đã chốt phương án xử lý làm đầu vào cho Activity 2.

| ID | Loại vấn đề | Mô tả & Tác động | Mức độ | Phương án xử lý đã chốt | Human quyết định |
|---|---|---|---|---|---|
| **R-01** | Conflict | Xung đột BR#6 (bệnh nhân chỉ hủy lịch) & BR#10 (nhân viên xác nhận lịch) với luồng tự động đổi lịch. | High | Áp dụng Q3 & Q12: mở rộng BR#6 riêng cho chấp nhận offer hợp lệ; giữ nguyên BR#10. | ☑ |
| **R-02** | Conflict | Mâu thuẫn vai trò Admin/Doctor với BR#12 (bảng `users` chỉ có `patient/staff`). | High | Áp dụng Q2: giữ 2 vai trò ở Release 1, lùi `admin` sang Release 2, thông báo bác sĩ không cần đăng nhập. | ☑ |
| **R-03** | Compatibility | Bảng `slots` chỉ có `available/booked`, thiếu trạng thái giữ chỗ tạm thời khi gửi offer. | High | Áp dụng Q7: bổ sung trạng thái `reserved` có TTL (15/5 phút) và cơ chế tự động giải phóng. | ☑ |
| **R-04** | Compatibility | 6 bảng & 15 API hiện hành chưa có `waiting_list`, `offers`, `notifications` và API đổi lịch nguyên tử. | Medium | Đưa danh mục mở rộng schema/API vào Impact Analysis (Activity 2). | ☑ |
| **R-05** | Edge Case | Race condition khi chấp nhận đồng thời, chấp nhận sát mốc timeout, hoặc gửi thông báo lỗi nhưng vẫn đếm giờ. | High | Áp dụng Q4, Q5, Q8: gửi offer tuần tự, khóa giao dịch với `one_active_appointment_per_slot`, chỉ đếm timeout khi gửi thành công. | ☑ |
| **R-06** | Edge Case | Hủy lịch cũ không đồng bộ khi nhận slot sớm hơn vi phạm BR#2 hoặc bỏ sót slot trống dây chuyền. | Medium | Áp dụng Q9: hủy lịch cũ và tạo lịch mới trong 1 transaction nguyên tử; gán mức `high` cho nhóm bị ảnh hưởng do bác sĩ đổi lịch. | ☑ |
| **R-07** | Missing | Thiếu thang đo mức độ khẩn cấp và giới hạn số lần từ chối offer liên tiếp. | Medium | Chốt 3 mức `high/medium/normal` (mặc định `normal`, chỉ `staff` nâng mức) và giới hạn tối đa 3 lần từ chối (`paused`). | ☑ |
| **R-08** | Ambiguous | Thiếu KPI định lượng cho Success Criteria (cam kết vận hành bắt buộc Stakeholder chốt). | Medium | Chốt Q11: lấp đầy slot hủy ≥ 70%, thời gian phát offer ≤ 2 phút, giảm ≥ 50% thời gian điều phối thủ công. | ☑ |
| **R-09** | NFR Gap | Thiếu SLA hiệu năng, cơ chế retry thông báo và audit log (cam kết vận hành bắt buộc Stakeholder chốt). | Medium | Chốt SLA phát offer ≤ 2 phút, retry 3 lần/2 phút (Q8) và bắt buộc lưu audit log mọi chuyển đổi trạng thái slot/offer. | ☑ |
| **R-10** | Privacy & Fairness | Gửi offer đồng loạt bất lợi cho người lớn tuổi; lộ mức độ khẩn cấp vi phạm quyền riêng tư y tế. | Medium | Áp dụng Q5 & Q10: gửi offer tuần tự, ẩn thông tin bệnh nhân khác, giới hạn quyền xem mức khẩn cấp cho `staff`. | ☑ |
