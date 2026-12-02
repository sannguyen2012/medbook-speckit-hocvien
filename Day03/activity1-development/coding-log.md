# Bước 2: Coding Log — TASK-01 (Đăng ký danh sách chờ cho Bệnh nhân)

> **Task ID:** `TASK-01`  
> **Task name:** Hiện thực đăng ký danh sách chờ cho Bệnh nhân (`POST /api/waiting-list`)  
> **User Story liên quan:** `US-01` (`AC-01.1`, `AC-01.2`, `AC-01.3`, `AC-01.4`)  
> **Cơ sở hiện thực:** `Day03/activity1-development/development-context.md` + `medbook/context/boi-canh-chung/10-nguyen-tac-va-rang-buoc.md`.

---

## 1. Tóm tắt trước khi sinh mã nguồn

- **Thành phần tái sử dụng (Reuse):** `demoAuth`, `requireRole("patient")`, `httpError`, `pool.query`, `slotSelect`, `appointmentRepository.findDetailedById`.
- **Thành phần mở rộng (Extend):**
  - `medbook/src/db/migrate.js` — thêm bảng `waiting_list_entries` và 2 chỉ mục (`one_active_waiting_entry_per_patient_target`, `idx_waiting_list_matching`).
  - `medbook/src/utils/validate.js` — giữ nguyên `toInt`/`required`, bổ sung `parsePositiveInt`, `parseIsoDate`, `parseTimeHHMM`, `formatDateInTimezone`.
  - `medbook/src/repositories/doctorRepository.js` — bổ sung `findDoctorById`, `findSpecializationById`.
  - `medbook/src/repositories/slotRepository.js` — bổ sung `listAvailableByTarget`.
  - `medbook/src/repositories/appointmentRepository.js` — bổ sung `findActiveConflictsForPatient`.
  - `medbook/server.js` — mount `waitingListRoutes` dưới prefix `/api`.
- **Thành phần tạo mới (New):**
  - `medbook/src/repositories/waitingListRepository.js`
  - `medbook/src/services/waitingListService.js`
  - `medbook/src/routes/waitingList.routes.js`

---

## 2. Danh sách file đã thay đổi / tạo mới

| File | Loại | Mô tả thay đổi chính |
|---|---|---|
| `medbook/src/db/migrate.js` | **Modified** | Thêm DDL idempotent cho `waiting_list_entries`, CHECK constraint khung giờ/priority/status, partial unique index `one_active_waiting_entry_per_patient_target` (`where status in ('waiting', 'offered')`) và `idx_waiting_list_matching`. |
| `medbook/src/utils/validate.js` | **Modified** | Bổ sung bộ validator chặt (`parsePositiveInt`, `parseIsoDate`, `parseTimeHHMM`, `formatDateInTimezone`) khắc phục `HT-GAP-05`, `HT-GAP-11`, `HT-GAP-23`; giữ nguyên hàm cũ `toInt`, `required`. |
| `medbook/src/repositories/doctorRepository.js` | **Modified** | Bổ sung `findDoctorById(id)` và `findSpecializationById(id)` bằng SQL tham số hóa. |
| `medbook/src/repositories/slotRepository.js` | **Modified** | Bổ sung `listAvailableByTarget({ doctorId, specializationId, date, startTime, endTime })` tái sử dụng `slotSelect`, chỉ trả slot `status = 'available'`. |
| `medbook/src/repositories/appointmentRepository.js` | **Modified** | Bổ sung `findActiveConflictsForPatient({ patientId, date, startTime, endTime, excludeAppointmentId })` kiểm tra xung đột lịch hẹn `booked/confirmed` (`BR#2`). |
| `medbook/src/repositories/waitingListRepository.js` | **Created** | Hiện thực SQL thuần tham số hóa cho `findDetailedById`, `findActiveDuplicate`, `createEntry`. |
| `medbook/src/services/waitingListService.js` | **Created** | Hiện thực `registerForPatient`, factory `createWaitingListService` (hỗ trợ DI cho Unit Test) và `toPatientWaitingListDto` (ẩn `priority`, `declineCount` theo `Q10`). |
| `medbook/src/routes/waitingList.routes.js` | **Created** | Hiện thực `POST /api/waiting-list` gắn `demoAuth` + `requireRole("patient")`, bóc tách tường minh field từ `req.body` (không spread `...req.body`). |
| `medbook/server.js` | **Modified** | Đăng ký `waitingListRoutes` tại `/api`, giữ nguyên toàn bộ 16 endpoint cũ. |

---

## 3. Business Rules & Acceptance Criteria đã hiện thực

| Mã | Trạng thái | Vị trí hiện thực | Ghi chú kiểm chứng |
|---|---|---|---|
| **AC-01.1** | Đã hiện thực | `waitingListService.js`, `waitingListRepository.js`, `waitingList.routes.js` | Tạo bản ghi `priority = 'normal'`, `status = 'waiting'`, trả `HTTP 201` + `PatientWaitingListDTO`. |
| **AC-01.2** | Đã hiện thực | `waitingListService.js`, `slotRepository.js` | Nếu có `>= 1` slot `available` phù hợp thì không tạo bản ghi, trả `HTTP 200` kèm `action: "redirect_to_booking"`, `bookingEndpoint: "/api/appointments"`, `availableSlots`. |
| **AC-01.3** | Đã hiện thực | `validate.js`, `waitingListService.js`, `migrate.js` | Từ chối ngày quá khứ / định dạng sai / thiếu bác sĩ & chuyên khoa / bác sĩ không khớp chuyên khoa (`400`), không tồn tại (`404`), trùng đăng ký `waiting/offered` (`409`, kèm phòng thủ cuối bằng unique index + bắt lỗi PG `23505`). |
| **AC-01.4** | Đã hiện thực | `waitingListService.js`, `appointmentRepository.js` | Chặn lịch hoạt động trùng giờ (`BR#2`) trả `409`; cho phép gắn `replaceAppointmentId` (`Q9`) sau khi xác thực quyền sở hữu (`BR#9`), trạng thái hoạt động và mốc thời gian sớm hơn. |
| **BR#1** | Đã hiện thực | `waitingListService.js`, `doctorRepository.js` | Suy ra `specializationId` từ bác sĩ đã chọn; báo `400` nếu client gửi `specializationId` không khớp bác sĩ. |
| **BR#2** | Đã hiện thực | `waitingListService.js`, `appointmentRepository.js` | Kiểm tra xung đột lịch hẹn hoạt động (`booked/confirmed`) trên cùng ngày/khoảng giờ, loại trừ `replaceAppointmentId`. |
| **BR#7** | Đã hiện thực | `slotRepository.js` | `listAvailableByTarget` chỉ truy vấn `s.status = 'available'`. |
| **BR#9** | Đã hiện thực | `waitingList.routes.js`, `waitingListService.js` | `patientId` chỉ lấy từ `req.user.patientId`; kiểm tra sở hữu `replaceAppointmentId` tại tầng service (`403`). |
| **BR#12** | Đã hiện thực | `waitingList.routes.js` | Áp dụng `demoAuth` và `requireRole("patient")`. |
| **Q1 & Q10** | Đã hiện thực | `waitingListService.js` | Ép cứng `priority = 'normal'`, bỏ qua mọi giá trị `priority` từ body, lọc ẩn `priority` và `declineCount` trong `toPatientWaitingListDto`. |

---

## 4. Các giả định đã áp dụng (từ Open Questions ở Bước 1)

1. **`OQ-T1-01` (`doctorId = null`):** Cho phép bệnh nhân chỉ chọn `specializationId`; kiểm tra slot `available` trên toàn bộ bác sĩ của chuyên khoa đó và chặn trùng trên `(patient_id, specialization_id, coalesce(doctor_id, 0), preferred_date)`.
2. **`OQ-T1-02` (Khung giờ tùy chọn):** Hỗ trợ `preferredStartTime` & `preferredEndTime` tùy chọn để kiểm tra giao khoảng giờ `BR#2`; nếu bỏ trống thì kiểm tra xung đột theo cả ngày `preferredDate`.
3. **`OQ-T1-03` (Ràng buộc `replaceAppointmentId`):** Lịch cũ phải thuộc chính bệnh nhân, đang ở trạng thái `booked/confirmed`, và `preferredDate <= existingAppointment.date` (nếu cùng ngày và có khung giờ thì `preferredStartTime < existingAppointment.startTime`).
4. **`OQ-T1-04` (Khóa chính `serial`):** Dùng `serial primary key` đồng bộ với 6 bảng hiện có của MedBook.
5. **`OQ-T1-05` (Múi giờ):** Dùng `APP_TIMEZONE` mặc định `Asia/Ho_Chi_Minh`.

---

## 5. Những nội dung còn lại cần thực hiện (ngoài phạm vi `TASK-01`)

- `TASK-02`: Endpoint đăng ký chờ tại quầy và cập nhật mức khẩn cấp phía nhân viên (`US-07`, `US-08`).
- `TASK-03` → `TASK-06`: Trạng thái slot `reserved`, Transactional Outbox khi hủy lịch, Matching Engine, phản hồi Offer nguyên tử, Timeout Sweeper và Notification Worker (`US-02`, `US-03`, `US-06`, `US-09`).
- `TASK-07`: Giao diện người dùng Vanilla JS và hộp thoại nhắc việc báo bác sĩ (`US-10` / `BR#4` workaround).
- `TASK-08`: Xem và tự hủy danh sách chờ của bệnh nhân (`US-04`, `US-05`).
- Kiểm thử tích hợp với PostgreSQL thật (`npm test` cho 14 test cũ + API test mới) ở giai đoạn QA (Activity 2) khi có PostgreSQL runtime.
