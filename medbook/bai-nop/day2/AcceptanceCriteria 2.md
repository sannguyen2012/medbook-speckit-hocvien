# Acceptance Criteria — 3 Core User Stories (13 Testable Scenarios)

## US-01: Bệnh nhân đăng ký vào danh sách chờ

| AC ID | Loại tình huống | Given | When | Then |
|---|---|---|---|---|
| **AC-01.1** | Happy Path | Bệnh nhân đã đăng nhập (`role: patient`); bác sĩ/chuyên khoa không còn slot `available` trong ngày khám ≥ hiện tại. | Gửi yêu cầu đăng ký danh sách chờ hợp lệ. | Tạo bản ghi chờ `priority="normal"`, `status="waiting"`, lưu `created_at`, trả **HTTP 201** và hiển thị xác nhận. |
| **AC-01.2** | Alternative | Bác sĩ và ngày khám đã chọn còn ít nhất 01 slot `available`. | Gửi yêu cầu đăng ký danh sách chờ. | Không tạo bản ghi chờ; trả danh sách slot `available` và điều hướng sang đặt lịch trực tiếp (`POST /appointments`). |
| **AC-01.3** | Exception | Bệnh nhân đã đăng nhập. | Gửi ngày khám quá khứ, thiếu bác sĩ/chuyên khoa, hoặc trùng bản ghi `waiting` cùng bác sĩ & ngày. | Từ chối tạo bản ghi; trả **HTTP 400** (dữ liệu sai) hoặc **HTTP 409** (trùng đăng ký) kèm thông báo lỗi cụ thể. |
| **AC-01.4** | Conflict | Bệnh nhân đã có lịch hoạt động (`booked/confirmed`) trùng giờ (BR#2), hoặc đăng ký chờ slot sớm hơn lịch hiện tại (Q9). | Gửi yêu cầu đăng ký danh sách chờ. | Trùng giờ: từ chối **HTTP 409** (BR#2). Chờ slot sớm hơn: lưu bản ghi chờ và gắn `replace_appointment_id` (Q9). |

## US-06: Tự động lọc & xếp hạng ứng viên khi phát sinh slot trống

| AC ID | Loại tình huống | Given | When | Then |
|---|---|---|---|---|
| **AC-06.1** | Happy Path | Lịch bị hủy (`cancelled`) phát sinh slot trống X; có nhiều ứng viên `waiting` khớp bác sĩ/chuyên khoa và không trùng giờ (BR#2). | Hệ thống lọc ứng viên (≤ 2 phút theo Q11) và nhân viên xem danh sách. | Trả danh sách sắp xếp theo `priority (high > medium > normal)` → `created_at ASC` → `waiting_list_id ASC` (Q1, Q5); chuyển slot X sang `reserved` (Q7) và phát offer cho ứng viên đầu tiên. |
| **AC-06.2** | Alternative | Slot X trống nhưng không có ứng viên `waiting` phù hợp hoặc tất cả đều trùng giờ (BR#2). | Hệ thống chạy lọc danh sách chờ cho slot X. | Giữ `slots.status="available"` công khai và hiển thị "Không có ứng viên phù hợp". |
| **AC-06.3** | Exception | Hai bệnh nhân A, B cùng `priority="high"` và cùng `created_at` đến giây; `waiting_list_id` của A < B. | Hệ thống xếp hạng và phát offer cho slot X. | Xếp A trước B theo `waiting_list_id ASC` (Q5), chỉ phát 01 offer tuần tự cho A; B giữ trạng thái `waiting`. |
| **AC-06.4** | Conflict | Slot X đã bị đánh dấu bận hoặc `booked` trước khi khóa slot phát offer. | Thực hiện khóa slot X để phát offer. | Hủy thao tác, trả **HTTP 409 Conflict** (BR#7), không tạo offer và cập nhật lại trạng thái slot mới nhất. |

## US-03: Bệnh nhân phản hồi đề xuất khung giờ khám

| AC ID | Loại tình huống | Given | When | Then |
|---|---|---|---|---|
| **AC-03.1** | Happy Path | Bệnh nhân có offer `pending` còn hạn cho slot X (`reserved`), không trùng giờ (BR#2), slot X chưa có lịch hoạt động (BR#3). | Chọn **Chấp nhận** trước hạn. | Trong 1 transaction nguyên tử: tạo lịch mới `status="booked"` (Q3, BR#10), `slots.status="booked"` (BR#8), `offer="accepted"`, mục chờ `fulfilled`; nếu có `replace_appointment_id` thì đồng thời chuyển lịch cũ sang `cancelled` và trả slot cũ về `available` (Q9). |
| **AC-03.2** | Alternative (Từ chối) | Bệnh nhân có offer `pending` còn hạn cho slot X (`reserved`). | Chọn **Từ chối**. | Chuyển `offer="declined"`, tăng bộ đếm từ chối thêm 1 (< 3 giữ `waiting`; = 3 chuyển `paused`) và phát offer cho ứng viên kế tiếp trong ≤ 2 phút (hoặc trả slot X về `available` nếu hết ứng viên). |
| **AC-03.3** | Timeout | Offer gửi thành công (Q8) và đã quá đúng **15 phút** (hoặc **5 phút** nếu giờ khám < 2 giờ theo Q4) không có phản hồi. | Scheduler kiểm tra hết hạn chạy. | Chuyển `offer="expired"`, vô hiệu hóa quyền chấp nhận và phát offer cho ứng viên kế tiếp (hoặc trả slot X về `available`). |
| **AC-03.4** | Conflict (Slot hết) | Bệnh nhân chấp nhận offer cho slot X nhưng lúc commit DB thì slot X đã `booked`. | Thực thi transaction tạo lịch hẹn. | Rollback transaction, trả **HTTP 409 Conflict** (BR#7, `one_active_appointment_per_slot`), hiển thị "Khung giờ khám không còn khả dụng" và giữ nguyên vị trí `waiting`. |
| **AC-03.5** | Exception | Offer đã `expired/declined/accepted`, hoặc người thao tác không phải chủ sở hữu offer (BR#9). | Gửi yêu cầu chấp nhận/từ chối offer. | Từ chối xử lý; trả **HTTP 403 Forbidden** (sai chủ sở hữu) hoặc **HTTP 410 Gone** (offer hết hạn/đóng), giữ nguyên `slots` và `appointments`. |
