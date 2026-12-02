# API Specification — TASK-01 (`POST /api/waiting-list`)

> **Mục đích:** Tài liệu đặc tả API thuộc Development Package bàn giao cho nhóm QA (Activity 2).  
> **Phạm vi:** Endpoint mới của `TASK-01` (`US-01`). Toàn bộ 16 endpoint hiện hữu của MedBook giữ nguyên hợp đồng (`Nguyên tắc I`).

---

## 1. Quy ước chung

- **Base path:** `/api`
- **Authentication:** Header `X-Demo-User-Id: <userId>` (`demoAuth`)
- **Authorization:** Chỉ tài khoản có `role = "patient"` (`requireRole("patient")`)
- **Content-Type:** `application/json`
- **Định dạng phản hồi:**
  - Thành công: `{ "data": { ... } }`
  - Lỗi: `{ "error": "<Thông báo tiếng Việt ngắn gọn, không lộ SQL>" }`

---

## 2. Endpoint: `POST /api/waiting-list`

Đăng ký bệnh nhân đang đăng nhập vào danh sách chờ khám cho một bác sĩ hoặc chuyên khoa vào ngày khám mong muốn (`US-01`, `AC-01.1`–`AC-01.4`).

### 2.1. Headers
| Header | Bắt buộc | Mô tả |
|---|---|---|
| `Content-Type` | Có | `application/json` |
| `X-Demo-User-Id` | Có | Mã người dùng demo có `role = "patient"` |

### 2.2. Request Body (`application/json`)

| Trường | Kiểu | Bắt buộc | Quy tắc kiểm tra |
|---|---|---|---|
| `doctorId` | `integer` (> 0) | Có điều kiện* | Mã bác sĩ mong muốn (`BR#1`). Bắt buộc truyền ít nhất `doctorId` hoặc `specializationId`. |
| `specializationId` | `integer` (> 0) | Có điều kiện* | Mã chuyên khoa mong muốn. Nếu gửi kèm `doctorId`, phải khớp chuyên khoa của bác sĩ đó. |
| `preferredDate` | `string` (`YYYY-MM-DD`) | **Có** | Ngày hợp lệ theo dương lịch và `>=` ngày hiện tại (theo `APP_TIMEZONE`, mặc định `Asia/Ho_Chi_Minh`). |
| `preferredStartTime` | `string` (`HH:MM`) | Không | Khung giờ bắt đầu mong muốn (tùy chọn). Nếu gửi phải gửi kèm `preferredEndTime`. |
| `preferredEndTime` | `string` (`HH:MM`) | Không | Khung giờ kết thúc mong muốn (tùy chọn). Phải `>` `preferredStartTime`. |
| `replaceAppointmentId` | `integer` (> 0) | Không | Mã lịch hẹn hiện có (`booked/confirmed`) của chính bệnh nhân muốn thay thế khi có slot sớm hơn (`Q9`, `AC-01.4`). |

> **Lưu ý bảo mật (`BR#9`, `Q10`):** Các trường `patientId`, `priority`, `status` (nếu client gửi lên) đều bị bỏ qua; `patientId` lấy từ `req.user.patientId`, `priority` luôn gán `'normal'`, `status` luôn gán `'waiting'`.

**Ví dụ Request (Đăng ký theo bác sĩ):**
```json
{
  "doctorId": 1,
  "preferredDate": "2026-12-10",
  "preferredStartTime": "08:00",
  "preferredEndTime": "10:00",
  "replaceAppointmentId": 5
}
```

### 2.3. Responses

#### `201 Created` — Đăng ký danh sách chờ thành công (`AC-01.1`, `AC-01.4`)
```json
{
  "data": {
    "id": 12,
    "patientId": 1,
    "doctorId": 1,
    "doctorName": "BS. Nguyễn Minh Khoa",
    "specializationId": 1,
    "specialization": "Nội tổng quát",
    "preferredDate": "2026-12-10",
    "preferredStartTime": "08:00",
    "preferredEndTime": "10:00",
    "status": "waiting",
    "replaceAppointmentId": 5,
    "createdAt": "2026-12-02 21:45",
    "message": "Đã đăng ký vào danh sách chờ thành công"
  }
}
```
> **Quyền riêng tư (`Q10`):** Phản hồi không bao gồm trường `priority` và `declineCount`.

#### `200 OK` — Còn slot trống, điều hướng đặt lịch trực tiếp (`AC-01.2`)
Không tạo bản ghi mới trong `waiting_list_entries`.
```json
{
  "data": {
    "action": "redirect_to_booking",
    "message": "Hiện vẫn còn khung giờ trống phù hợp, vui lòng đặt lịch trực tiếp",
    "bookingEndpoint": "/api/appointments",
    "availableSlots": [
      {
        "id": 1,
        "doctorId": 1,
        "doctorName": "BS. Nguyễn Minh Khoa",
        "title": "Bác sĩ chuyên khoa II",
        "room": "P.201",
        "specializationId": 1,
        "specialization": "Nội tổng quát",
        "date": "2026-12-10",
        "startTime": "08:30",
        "endTime": "09:00",
        "status": "available"
      }
    ]
  }
}
```

### 2.4. Bảng Mã lỗi

| HTTP Status | Điều kiện phát sinh | Ví dụ `error` | AC / BR liên quan |
|---|---|---|---|
| `400 Bad Request` | Thiếu `preferredDate`; ngày sai định dạng hoặc không tồn tại; ngày ở quá khứ; thiếu cả `doctorId` và `specializationId`; ID không phải số nguyên dương; chỉ có 1 trong 2 giờ bắt đầu/kết thúc hoặc `end <= start`; `doctorId` không khớp `specializationId`; `preferredDate`/giờ không sớm hơn `replaceAppointmentId`. | `"Ngày khám không được nằm trong quá khứ"`, `"Cần chọn bác sĩ hoặc chuyên khoa"`, `"Bác sĩ không thuộc chuyên khoa đã chọn"` | `AC-01.3`, `AC-01.4`, `BR#1`, `Q9` |
| `401 Unauthorized` | Thiếu hoặc sai header `X-Demo-User-Id`. | `"Thiếu tài khoản demo"` | `BR#12` |
| `403 Forbidden` | Người gọi có vai trò `staff`; tài khoản không gắn `patientId`; hoặc `replaceAppointmentId` thuộc về bệnh nhân khác. | `"Không đủ quyền"`, `"Không đủ quyền thao tác trên lịch hẹn này"` | `BR#9`, `BR#12` |
| `404 Not Found` | `doctorId`, `specializationId`, hoặc `replaceAppointmentId` không tồn tại. | `"Không tìm thấy bác sĩ"`, `"Không tìm thấy chuyên khoa"`, `"Không tìm thấy lịch hẹn cần thay thế"` | `AC-01.3` |
| `409 Conflict` | Bệnh nhân đã có lịch hoạt động (`booked/confirmed`) trùng thời gian (`BR#2`); hoặc lịch `replaceAppointmentId` đã hủy (`cancelled`); hoặc đã có bản ghi chờ đang hoạt động (`waiting/offered`) cho cùng mục tiêu & ngày khám (kể cả khi gửi song song chạm unique index `23505`). | `"Bạn đã có lịch hẹn hoạt động trùng thời gian này"`, `"Bạn đã đăng ký danh sách chờ cho mục tiêu và ngày khám này"` | `AC-01.3`, `AC-01.4`, `BR#2` |
