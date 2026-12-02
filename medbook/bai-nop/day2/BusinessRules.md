# Business Rules & Approved Decisions (MedBook)

## 1. Existing MedBook Business Rules (BR#1 – BR#12)
- **BR#1:** Một lịch khám chỉ thuộc 1 bác sĩ.
- **BR#2:** Một bệnh nhân không được đặt hai lịch trùng giờ.
- **BR#3:** Một slot tối đa một bệnh nhân.
- **BR#4:** Lịch đã xác nhận phải thông báo cho bác sĩ.
- **BR#5:** Nhân viên có thể đổi lịch.
- **BR#6 (Cập nhật có phạm vi theo Q12):** Bệnh nhân chỉ có thể hủy lịch và không được tự ý đổi lịch tùy tiện; **tuy nhiên** được phép chấp nhận/từ chối đề xuất đổi lịch (reschedule offer) hợp lệ do hệ thống/nhân viên phát ra.
- **BR#7:** Chỉ đặt được slot đang ở trạng thái `available` (hoặc `reserved` cho đúng chủ sở hữu offer theo Q7); slot đã đặt bị từ chối (HTTP 409).
- **BR#8:** Đặt lịch thành công: `appointment = "booked"`, `slot = "booked"`. Hủy lịch: `appointment = "cancelled"`, slot trở lại `available` (hoặc `reserved` nếu kích hoạt offer ngay).
- **BR#9:** Bệnh nhân chỉ được thao tác trên lịch/yêu cầu chờ/offer của chính mình; nhân viên được thao tác cho bất kỳ bệnh nhân nào.
- **BR#10:** Chỉ nhân viên mới xác nhận lịch (`booked` → `confirmed`); không thao tác trên lịch đã `cancelled` (trạng thái cuối).
- **BR#11:** Không mở lại (`available`) slot đang còn lịch hẹn hoạt động; muốn giải phóng slot phải hủy lịch.
- **BR#12:** Hệ thống Release 1 giữ nguyên 2 vai trò đăng nhập (`patient` và `staff`); bác sĩ là thực thể dữ liệu, không đăng nhập.

## 2. Requirement Clarification Log (12/12 Approved Decisions)

| ID | Chủ đề | Stakeholder | Quyết định đã phê duyệt | Status |
|---|---|---|---|---|
| **Q1** | Quy tắc lựa chọn bệnh nhân | Medical Staff | Ưu tiên mức độ khẩn cấp (`high > medium > normal`), sau đó theo thời gian đăng ký sớm nhất (FIFO). | Answered |
| **Q2** | Phân quyền Actor | Admin / PO | Giữ 2 vai trò `patient/staff` cho Release 1; vai trò `admin` lùi sang Release 2; bác sĩ không đăng nhập, nhận thông báo qua email/SMS. | Answered |
| **Q3** | Trạng thái lịch sau chấp nhận offer | Medical Staff | Tạo lịch ở trạng thái `booked`; nhân viên xác nhận `booked → confirmed` (tuân thủ BR#10). | Answered |
| **Q4** | Thời hạn phản hồi (Timeout) | Medical Staff | Mặc định **15 phút** (**5 phút** nếu giờ khám còn < 2 giờ). Hết hạn tự động chuyển `expired` và phát offer cho người kế tiếp. | Answered |
| **Q5** | Nhiều bệnh nhân ngang ưu tiên | Medical Staff / Admin | Gửi đề xuất **tuần tự từng người**. Nếu trùng mức khẩn cấp và thời gian đăng ký đến giây, phân định theo `waiting_list_id ASC`. | Answered |
| **Q6** | Nhiều khung giờ cùng khả dụng | Medical Staff / Patient Rep | Đề xuất **01 slot phù hợp sớm nhất** khớp bác sĩ/chuyên khoa. | Answered |
| **Q7** | Tạm giữ slot (Hold/Reserved) | Medical Staff / Tech Lead | **Có.** Bổ sung trạng thái `reserved` (TTL 15/5 phút) cho `slots`; tự động trả về `available` khi hết ứng viên hoặc timeout. | Answered |
| **Q8** | Kênh & độ tin cậy thông báo | Admin / Medical Staff | In-app + SMS/Email. Retry tối đa 3 lần trong 2 phút; nếu vẫn lỗi đánh dấu `delivery_failed`, không tính timeout và cảnh báo `staff`. | Answered |
| **Q9** | Hủy lịch cũ & bác sĩ đổi lịch | Medical Staff | Hủy lịch cũ (`cancelled`) và tạo lịch mới (`booked`) trong **1 transaction nguyên tử**. Nhóm bị ảnh hưởng do bác sĩ đổi lịch gán mức `high`. | Answered |
| **Q10** | Quyền riêng tư & mức khẩn cấp | Admin / Legal | Bệnh nhân chỉ xem trạng thái cá nhân (ẩn người khác). Mức mặc định `normal`; chỉ `staff` được xem/cập nhật lên `medium/high`. | Answered |
| **Q11** | KPI thành công | Ban vận hành / Admin | Lấp đầy slot hủy ≥ 70%; thời gian phát offer ≤ 2 phút; giảm ≥ 50% thời gian điều phối thủ công. | Answered |
| **Q12** | Cập nhật BR#6 | Medical Staff / PO | Cho phép bệnh nhân chấp nhận/từ chối offer đổi lịch hợp lệ; vẫn giữ bước xác nhận cuối thuộc `staff` (BR#10). | Answered |
