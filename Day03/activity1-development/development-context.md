# Bước 1: Development Context — TASK-01 (Đăng ký danh sách chờ cho Bệnh nhân)

> **Vai trò:** Senior Full-Stack Software Engineer  
> **Task ID:** `TASK-01`  
> **Task name:** Hiện thực đăng ký danh sách chờ cho Bệnh nhân (`POST /api/waiting-list`)  
> **Task objective:** Hiện thực hoàn chỉnh luồng backend (DB migration, repository, service, REST API) cho phép bệnh nhân đăng ký vào danh sách chờ khi không còn slot trống, chuyển hướng khi còn slot `available`, kiểm tra xung đột lịch hẹn (`BR#2`) và hỗ trợ gắn `replaceAppointmentId` (`Q9`), đồng thời tuân thủ quyền riêng tư (`Q10`) và không ảnh hưởng 16 API hiện có.  
> **Related User Story:** `US-01` (`AC-01.1`, `AC-01.2`, `AC-01.3`, `AC-01.4`)  
> **Phạm vi:** Chỉ bao gồm thông tin liên quan trực tiếp đến `TASK-01`; không sinh mã nguồn và không mở rộng sang các task khác (`TASK-02` → `TASK-08`).

---

## 1. Requirement, User Story và Acceptance Criteria liên quan

### User Story
- **`US-01` (Must Have — Patient):** *"Là Bệnh nhân, tôi muốn đăng ký vào danh sách chờ cho bác sĩ hoặc chuyên khoa mong muốn khi chưa có slot trống, để có cơ hội được khám sớm khi phát sinh lịch hủy."*
  - **Mối liên hệ:** Đây là User Story duy nhất được hiện thực trong `TASK-01`.
  - **Căn cứ:** `medbook/bai-nop/day2/UserStories.md`, `PrioritizedBacklog.md`.

### Acceptance Criteria cần đáp ứng trực tiếp

| AC ID | Loại tình huống | Hành vi yêu cầu (Given – When – Then) | Cách dự kiến hiện thực trong `TASK-01` |
|---|---|---|---|
| **AC-01.1** | Happy Path | **Given** Bệnh nhân đã đăng nhập (`role: patient`); bác sĩ/chuyên khoa không còn slot `available` trong ngày khám `>=` hiện tại. **When** Gửi yêu cầu đăng ký danh sách chờ hợp lệ. **Then** Tạo bản ghi chờ `priority = "normal"`, `status = "waiting"`, lưu `created_at`, trả **HTTP 201** và thông báo xác nhận (ẩn `priority` trong phản hồi). | `waitingListService.registerForPatient` kiểm tra hợp lệ → xác nhận không còn slot trống → gọi `waitingListRepository.createEntry` với `priority = 'normal'`, `status = 'waiting'` → map qua `toPatientWaitingListDto` → route trả `201`. |
| **AC-01.2** | Alternative | **Given** Bác sĩ (hoặc chuyên khoa) và ngày khám đã chọn còn ít nhất 01 slot `available`. **When** Gửi yêu cầu đăng ký danh sách chờ. **Then** Không tạo bản ghi chờ; trả danh sách slot `available` và chỉ dẫn điều hướng sang đặt lịch trực tiếp (`POST /api/appointments`). | Kiểm tra `slotRepository.listAvailableForWaitingTarget` trước khi chèn; nếu `availableSlots.length > 0` trả `HTTP 200` kèm `{ data: { action: "redirect_to_booking", availableSlots, bookingEndpoint: "/api/appointments", message } }`, không ghi DB. |
| **AC-01.3** | Exception | **Given** Bệnh nhân đã đăng nhập. **When** Gửi ngày khám quá khứ, thiếu bác sĩ/chuyên khoa (hoặc dữ liệu sai định dạng/không tồn tại), hoặc trùng bản ghi `waiting` cùng bác sĩ & ngày. **Then** Từ chối tạo bản ghi; trả **HTTP 400** (dữ liệu sai) hoặc **HTTP 409** (trùng đăng ký) kèm thông báo lỗi tiếng Việt cụ thể. | Validate chặt định dạng `YYYY-MM-DD`, ngày `>= today`, tồn tại `doctor`/`specialization` (`400`/`404`); kiểm tra trùng bản ghi `waiting` + phòng thủ cuối bằng partial unique index ở DB (bắt mã lỗi PG `23505` → `409`). |
| **AC-01.4** | Conflict | **Given** Bệnh nhân đã có lịch hoạt động (`booked/confirmed`) trùng giờ (`BR#2`), hoặc đăng ký chờ slot sớm hơn lịch hiện tại (`Q9`). **When** Gửi yêu cầu đăng ký danh sách chờ. **Then** Trùng giờ: từ chối **HTTP 409** (`BR#2`). Chờ slot sớm hơn: lưu bản ghi chờ và gắn `replace_appointment_id` (`Q9`). | Kiểm tra xung đột lịch hoạt động (`booked/confirmed`) theo khung giờ/ngày; nếu có `replaceAppointmentId`, xác thực lịch thuộc về chính bệnh nhân (`BR#9`), còn hoạt động (`booked/confirmed`), và đảm bảo ngày chờ không muộn hơn ngày lịch cũ (xem mục 9 về điểm **Cần xác nhận**). |

---

## 2. Business Rules cần hiện thực

| Rule ID | Nội dung quy tắc | Mối liên hệ với `TASK-01` | Cách dự kiến áp dụng | Căn cứ |
|---|---|---|---|---|
| **BR#1** | Một lịch khám chỉ thuộc 1 bác sĩ. | Khi bệnh nhân chọn `doctorId`, bản ghi chờ phải liên kết đúng `specialization_id` của bác sĩ đó; nếu gửi cả `doctorId` và `specializationId` không khớp phải từ chối (`400`). | Truy vấn `doctorRepository.findById` để xác thực bác sĩ và tự suy ra/đối chiếu `specializationId`. | `BusinessRules.md` |
| **BR#2** | Một bệnh nhân không được đặt hai lịch trùng giờ. | Codebase hiện tại **chưa có** kiểm tra này (`HT-GAP-03`), nên `TASK-01` phải tự kiểm tra trước khi tạo yêu cầu chờ (`AC-01.4`). | Truy vấn `appointmentRepository.findActiveOverlapsForPatient` (loại trừ `replaceAppointmentId` nếu đang chờ đổi lịch cũ sang sớm hơn) → nếu trùng trả `HTTP 409`. | `BusinessRules.md`, `AC-01.4`, `08-khoang-trong.md (HT-GAP-03)` |
| **BR#7** | Chỉ đặt được slot đang ở trạng thái `available`. | Xác định điều kiện chuyển hướng `AC-01.2`: chỉ tính các slot có `status = 'available'` (không tính `'booked'` hay `'reserved'`). | Truy vấn `slots` lọc chặt `status = 'available'`. | `BusinessRules.md`, `AC-01.2` |
| **BR#9** | Bệnh nhân chỉ được thao tác trên dữ liệu của chính mình. | `patientId` bắt buộc lấy từ `req.user.patientId` (không nhận từ body); nếu có `replaceAppointmentId`, phải kiểm tra lịch đó thuộc `req.user.patientId` tại tầng **service**. | Kiểm tra `existingAppointment.patientId === patientId` trong `waitingListService`; nếu sai chủ sở hữu trả `HTTP 403`. | `BusinessRules.md`, `10-nguyen-tac-va-rang-buoc.md`, `step_5_1 (R-SEC-01)` |
| **BR#12** | Hệ thống giữ nguyên 2 vai trò (`patient` và `staff`). | Chỉ tài khoản `role === 'patient'` được gọi `POST /api/waiting-list`; `staff` bị chặn `403` (staff dùng endpoint riêng ở `TASK-02`). | Dùng middleware `demoAuth`, `requireRole("patient")`. | `BusinessRules.md`, `step_4_architecture_blueprint.md` |
| **Q1 & Q10** | Mức ưu tiên mặc định là `normal`; bệnh nhân không được tự chọn và **không được thấy** trường `priority` trong phản hồi. | Chống leo thang ưu tiên qua payload (bỏ qua/từ chối trường `priority` nếu client gửi lên) và ẩn hoàn toàn `priority` khỏi JSON trả về. | Luôn ép cứng `priority = 'normal'` trong service; dùng serializer `toPatientWaitingListDto` loại bỏ `priority`. | `BusinessRules.md (Q1, Q10)`, `step_5_1 (R-SEC-01)` |
| **Q9** | Hỗ trợ chờ slot sớm hơn lịch hiện tại bằng cách gắn `replace_appointment_id`. | Lưu tham chiếu lịch hẹn cũ để `TASK-05` hủy nguyên tử khi bệnh nhân chấp nhận offer. | Xác thực `replaceAppointmentId` tồn tại, thuộc về bệnh nhân, đang ở trạng thái `booked/confirmed`, rồi lưu vào cột `replace_appointment_id`. | `BusinessRules.md (Q9)`, `AC-01.4` |

---

## 3. Module, màn hình hoặc UI component liên quan

- **Backend Modules liên quan trực tiếp (`TASK-01`):**
  - `Auth & RBAC Middleware` (**Reuse**): `src/middleware/demoAuth.js`, `src/middleware/requireRole.js`.
  - `Master Data Repository` (**Extend read-only**): `src/repositories/doctorRepository.js` (bổ sung tra cứu bác sĩ/chuyên khoa theo `id`).
  - `Slot Repository` (**Extend read-only**): `src/repositories/slotRepository.js` (bổ sung truy vấn slot `available` theo bác sĩ/chuyên khoa & ngày).
  - `Appointment Repository` (**Extend read-only**): `src/repositories/appointmentRepository.js` (bổ sung kiểm tra lịch hoạt động trùng ngày/giờ và tìm lịch theo `id` để xác thực `replaceAppointmentId`).
  - `Waiting List Module` (**New**): `src/repositories/waitingListRepository.js`, `src/services/waitingListService.js`, `src/routes/waitingList.routes.js`.
  - `DB Migration & Server Wiring` (**Extend**): `src/db/migrate.js`, `server.js`.
- **UI Components (`public/js/views/patient.js`, `public/js/api.js`):**
  - **Mối liên hệ:** Sẽ gọi `POST /api/waiting-list` ở giai đoạn sau.
  - **Phạm vi trong `TASK-01`:** **Không sửa UI** trong `TASK-01` (đã tách sang `TASK-07` để giữ task gọn và không mở rộng phạm vi).

---

## 4. Service, API hoặc Utility có thể tái sử dụng hoặc cần thay đổi

| Thành phần | Trạng thái | Mối liên hệ với `TASK-01` | Cách sử dụng / thay đổi dự kiến | Căn cứ |
|---|---|---|---|---|
| `src/middleware/demoAuth.js` | **Reuse** | Xác thực header `X-Demo-User-Id` và gắn `req.user` (`{ id, role, patientId }`). | Gắn trực tiếp vào route `POST /api/waiting-list`, không sửa đổi. | `BR#12`, `Nguyên tắc I` |
| `src/middleware/requireRole.js` | **Reuse** | Kiểm tra `req.user.role === "patient"`, trả `403` nếu là `staff`. | Gắn `requireRole("patient")` vào route, không sửa đổi. | `BR#12`, `AC-01.1` |
| `src/errors.js` (`httpError`) | **Reuse** | Tạo đối tượng lỗi có `statusCode` và thông báo tiếng Việt. | Dùng cho mọi lỗi `400/403/404/409` trong `waitingListService`. | `05-api.md`, `10-nguyen-tac` |
| `src/db/pool.js` (`query`, `getClient`) | **Reuse** | Thực thi truy vấn SQL thuần tham số hóa PostgreSQL. | Gọi `query` từ các repository mới và mở rộng. | `Nguyên tắc IV` |
| `src/utils/validate.js` | **Extend (cẩn trọng)** | Hiện có `toInt` (dùng `parseInt` lỏng — `HT-GAP-11`) và `required`. | **Không sửa hành vi cũ** của `toInt`/`required` để bảo toàn 14 test cũ; bổ sung helper kiểm tra chặt `parsePositiveInt`, `isValidIsoDate`, `isValidTimeHHMM` dùng riêng cho module mới. | `Nguyên tắc I`, `HT-GAP-11` |
| `src/repositories/doctorRepository.js` | **Extend** | Cần kiểm tra `doctorId` và `specializationId` tồn tại & khớp nhau (`BR#1`, `AC-01.3`). | Thêm `findDoctorById(id)` và `findSpecializationById(id)` bằng SQL tham số hóa; giữ nguyên `listSpecializations` & `searchDoctors`. | `BR#1`, `AC-01.3` |
| `src/repositories/slotRepository.js` | **Extend** | Cần tìm slot `available` cho mục tiêu `(doctorId | specializationId, preferredDate)` (`AC-01.2`). | Thêm `listAvailableByTarget({ doctorId, specializationId, date, startTime, endTime })`; giữ nguyên toàn bộ hàm cũ. | `AC-01.2`, `BR#7` |
| `src/repositories/appointmentRepository.js` | **Extend** | Cần kiểm tra trùng lịch `BR#2` và xác thực `replaceAppointmentId` (`AC-01.4`, `Q9`). | Thêm `findActiveConflicts({ patientId, date, startTime, endTime, excludeAppointmentId })` và `findActiveById(id)`. | `AC-01.4`, `BR#2`, `BR#9`, `Q9` |
| `src/repositories/waitingListRepository.js` | **New** | Lưu trữ và kiểm tra trùng bản ghi chờ (`waiting_list_entries`). | Tạo `findActiveDuplicate(...)`, `createEntry(...)`, `findDetailedById(id)` bằng SQL tham số hóa. | `US-01`, `Nguyên tắc III, IV` |
| `src/services/waitingListService.js` | **New** | Chứa toàn bộ luật nghiệp vụ `US-01` (`AC-01.1`–`01.4`), kiểm tra quyền sở hữu `replaceAppointmentId`, ẩn `priority`. | Tạo `registerForPatient(...)` (hỗ trợ dependency injection cho unit testing mà không thay đổi hành vi mặc định). | `Nguyên tắc III`, `AC-01.1`–`01.4` |
| `src/routes/waitingList.routes.js` & `server.js` | **New / Extend** | Đăng ký endpoint mới `POST /api/waiting-list` trên Express app. | Tạo router chỉ đọc trường tường minh từ `req.body` (không spread `...req.body` — tránh `HT-GAP-07`), trả `201` hoặc `200`, mount tại `server.js` dưới `/api`. | `Nguyên tắc I, III`, `HT-GAP-07` |

---

## 5. Data Entity, DTO và Trạng thái dữ liệu liên quan

### 5.1. Bảng mới: `waiting_list_entries` (trong `src/db/migrate.js`)
Khớp với `step_4_architecture_blueprint.md` §4.1 và kiểu khóa chính `serial` (integer) hiện hữu của MedBook (`patients`, `doctors`, `specializations`, `appointments`):

| Cột | Kiểu PostgreSQL | Ràng buộc | Mục đích & Căn cứ |
|---|---|---|---|
| `id` | `serial primary key` | PK | Định danh nội bộ & tie-breaker `Q5` (giữ nhất quán `serial` với 6 bảng hiện có; xem mục 9 về UUID). |
| `patient_id` | `integer not null` | `references patients(id)` | Bệnh nhân đăng ký (`US-01`, `BR#9`). |
| `doctor_id` | `integer` | `references doctors(id)` (nullable) | Bác sĩ mong muốn; cho phép `null` nếu đăng ký theo chuyên khoa (`US-01`, `AC-01.1`). |
| `specialization_id` | `integer not null` | `references specializations(id)` | Chuyên khoa bắt buộc (tự điền từ `doctors.specialization_id` nếu có `doctor_id`) (`BR#1`). |
| `preferred_date` | `date not null` | Ngày khám mong muốn (`>= today`) | Ngày bệnh nhân muốn khám (`AC-01.1`, `AC-01.3`). |
| `preferred_start_time` | `time` | Nullable | Khung giờ bắt đầu mong muốn (tùy chọn, dùng kiểm tra trùng giờ chi tiết `BR#2` — **Cần xác nhận**). |
| `preferred_end_time` | `time` | Nullable | Khung giờ kết thúc mong muốn (tùy chọn — **Cần xác nhận**). |
| `priority` | `varchar(20) not null` | `default 'normal' check (priority in ('normal', 'medium', 'high'))` | Mức ưu tiên y tế (`Q1`, `Q10`); `TASK-01` luôn tạo `'normal'`. |
| `status` | `varchar(20) not null` | `default 'waiting' check (status in ('waiting', 'offered', 'fulfilled', 'cancelled', 'paused'))` | Vòng đời bản ghi chờ (`step_4` §4.2); `TASK-01` luôn tạo `'waiting'`. |
| `decline_count` | `integer not null` | `default 0 check (decline_count >= 0)` | Chuẩn bị cho `TASK-05` (`AC-03.2`). |
| `replace_appointment_id` | `integer` | `references appointments(id)` (nullable) | Lịch hẹn hiện tại cần hủy nguyên tử nếu nhận được slot sớm hơn (`Q9`, `AC-01.4`). |
| `created_at` | `timestamptz not null` | `default now()` | Mốc đăng ký FIFO (`Q1`, `AC-01.1`). |
| `updated_at` | `timestamptz not null` | `default now()` | Theo dõi lần cập nhật gần nhất. |

**Chỉ mục bắt buộc (Nguyên tắc V — Phòng thủ đồng thời tầng DB):**
1. `one_active_waiting_entry_per_patient_target`: Partial unique index trên `(patient_id, specialization_id, coalesce(doctor_id, 0), preferred_date)` với `where status in ('waiting', 'offered')` để ngăn tuyệt đối trùng đăng ký chờ khi bệnh nhân gửi 2 request song song (`AC-01.3`).
2. `idx_waiting_list_matching`: Index trên `(specialization_id, doctor_id, preferred_date, status, priority, created_at, id)` phục vụ truy vấn lọc nhanh cho `TASK-04`.

### 5.2. DTOs (Request / Response Contract cho `POST /api/waiting-list`)
- **Request Body (`RegisterWaitingListRequest`):**
  - `doctorId` *(integer, tùy chọn nếu có `specializationId`)*
  - `specializationId` *(integer, tùy chọn nếu có `doctorId`; bắt buộc có ít nhất 1 trong 2)*
  - `preferredDate` *(string `YYYY-MM-DD`, bắt buộc)*
  - `preferredStartTime` *(string `HH:MM`, tùy chọn)*
  - `preferredEndTime` *(string `HH:MM`, tùy chọn — bắt buộc nếu có `preferredStartTime` và phải `>` `preferredStartTime`)*
  - `replaceAppointmentId` *(integer, tùy chọn — `Q9`, `AC-01.4`)*
  - *Lưu ý bảo mật:* **Không nhận** `patientId`, `priority`, `status` từ client (`BR#9`, `Q10`).
- **Response `HTTP 201 Created` (`PatientWaitingListDTO` — `AC-01.1`, `AC-01.4`):**
  ```json
  {
    "data": {
      "id": 1,
      "patientId": 1,
      "doctorId": 1,
      "doctorName": "BS. Nguyễn Minh Khoa",
      "specializationId": 1,
      "specialization": "Nội tổng quát",
      "preferredDate": "2026-12-10",
      "preferredStartTime": null,
      "preferredEndTime": null,
      "status": "waiting",
      "replaceAppointmentId": null,
      "createdAt": "2026-12-02 21:45",
      "message": "Đã đăng ký vào danh sách chờ thành công"
    }
  }
  ```
  *(Cam kết `Q10`: **không** chứa trường `priority` và `declineCount`.)*
- **Response `HTTP 200 OK` (`RedirectAvailableSlotsDTO` — `AC-01.2`):**
  ```json
  {
    "data": {
      "action": "redirect_to_booking",
      "message": "Hiện vẫn còn khung giờ trống phù hợp, vui lòng đặt lịch trực tiếp",
      "bookingEndpoint": "/api/appointments",
      "availableSlots": [ ... ]
    }
  }
  ```

---

## 6. Source code hoặc file hiện có cần xem xét

| File hiện có | Dòng liên quan | Lý do cần xem xét |
|---|---|---|
| `medbook/src/db/migrate.js` | Toàn file (`L1-69`) | Kiểm tra quy ước viết DDL idempotent (`create table if not exists`, `create unique index if not exists`) và kiểu dữ liệu `serial`/`date`/`time`/`timestamptz`. |
| `medbook/server.js` | `L6-42` | Cách mount router dưới `/api` và error handler trung tâm (`error.statusCode \|\| 500`, chú ý `HT-GAP-06` không để lỗi SQL thô thoát ra ngoài). |
| `medbook/src/routes/appointments.routes.js` | `L1-27` | Mẫu chuẩn route `POST` dùng `demoAuth`, `requireRole("patient")`, lấy `req.user.patientId`, trả `201` dạng `{ data }`. |
| `medbook/src/repositories/slotRepository.js` | `L3-47` | Tái sử dụng `slotSelect(...)` đảm bảo cấu trúc object slot trả về ở `AC-01.2` đồng nhất 100% với `GET /api/doctors/:id/slots`. |
| `medbook/src/repositories/appointmentRepository.js` | `L51-80` | Kiểm tra cột & trạng thái bảng `appointments` (`booked`, `confirmed`, `cancelled`) để viết truy vấn kiểm tra trùng giờ `BR#2`. |
| `medbook/src/repositories/doctorRepository.js` | `L1-34` | Quy ước SQL tham số hóa và ánh xạ alias camelCase (`specializationId`). |
| `medbook/src/errors.js` & `src/utils/validate.js` | Toàn file | Tái sử dụng `httpError(statusCode, message)` và tránh dùng `toInt` lỏng (`HT-GAP-11`). |
| `medbook/.eslintrc.json` | Toàn file | Bắt buộc tuân thủ `semi: always`, `no-unused-vars` (`^_`), `no-undef`, CommonJS `require/module.exports`. |

---

## 7. Coding Conventions và Technical Constraints

Tuân thủ tuyệt đối `medbook/context/boi-canh-chung/10-nguyen-tac-va-rang-buoc.md` và `medbook/.eslintrc.json`:
1. **Nguyên tắc I (Không phá hợp đồng cũ):** Không sửa hành vi/contract của 16 endpoint và 14 test tích hợp hiện có (`tests/api.test.js`).
2. **Nguyên tắc II (Không thêm runtime dependency):** Chỉ dùng `express`, `pg` và built-in Node.js (`node:test`, `node:assert/strict` cho unit test).
3. **Nguyên tắc III (Phân lớp nghiêm ngặt):** `waitingList.routes.js` → `waitingListService.js` → repositories; route không chứa SQL/business logic; service không đụng `req/res` và **không gọi service khác**.
4. **Nguyên tắc IV (SQL thuần tham số hóa):** Mọi câu lệnh SQL dùng `$1, $2, ...`; tuyệt đối không nối chuỗi input người dùng; không ORM.
5. **Nguyên tắc V (An toàn đồng thời):** Dùng partial unique index `one_active_waiting_entry_per_patient_target` làm lớp phòng thủ cuối chống double-register; bắt lỗi PostgreSQL `23505` và trả `HTTP 409` thông điệp tiếng Việt.
6. **Chống lộ thông tin kỹ thuật (`HT-GAP-06`, `R-SEC-01`):** Mọi thông báo lỗi trả về client phải bằng tiếng Việt, ngắn gọn, không lộ tên bảng/ràng buộc SQL; kiểm tra quyền sở hữu `replaceAppointmentId` ở tầng service; không spread `...req.body` (`HT-GAP-07`).
7. **Quy ước code JS:** CommonJS (`require` / `module.exports`), dấu chấm phẩy cuối dòng (`;`), đặt tên camelCase cho JS/JSON và snake_case cho cột PostgreSQL.

---

## 8. Dependencies và Technical Risks

### Dependencies
- Phụ thuộc cấu trúc sẵn có của bảng `patients`, `doctors`, `specializations`, `slots`, `appointments` trong `src/db/migrate.js`.
- **Không** phụ thuộc vào `TASK-02` → `TASK-08`, Outbox Worker hay Notification Provider.

### Technical Risks
1. **Race condition khi bệnh nhân nhấn đăng ký 2 lần đồng thời (`AC-01.3`):** Kiểm tra `SELECT` trước rồi `INSERT` có thể bị lọt nếu 2 request cùng đi qua bước `SELECT`. *Giảm thiểu:* Partial unique index ở PostgreSQL + ánh xạ mã lỗi `23505` sang `HTTP 409`.
2. **Múi giờ ngày khám (`HT-GAP-23`):** PostgreSQL và Node.js mặc định chạy UTC, trong khi bệnh viện vận hành theo giờ Việt Nam (`UTC+7`). Từ 00:00 đến 06:59 sáng giờ VN, ngày UTC lùi 1 ngày so với ngày địa phương. *Giảm thiểu:* Chuẩn hóa hàm lấy ngày hôm nay theo múi giờ cấu hình (`APP_TIMEZONE`, mặc định `Asia/Ho_Chi_Minh`) và hỗ trợ inject `nowProvider` để test tất định.
3. **Lỗi định dạng ngày/giờ gây HTTP 500 từ PostgreSQL (`HT-GAP-05`, `HT-GAP-06`):** Nếu để chuỗi ngày không hợp lệ (ví dụ `"2026-02-31"` hoặc `"abc"`) xuống DB sẽ gây lỗi 500 lộ SQL. *Giảm thiểu:* Validate lịch thực (calendar date validation) và định dạng `HH:MM` ngay tại tầng service và trả `HTTP 400`.
4. **Truy cập chéo `replaceAppointmentId` (BOLA — `BR#9`):** Bệnh nhân truyền `replaceAppointmentId` của người khác để thăm dò hoặc gắn nhầm. *Giảm thiểu:* Kiểm tra `appointment.patientId === patientId` tại `waitingListService`, trả `HTTP 403`.

---

## 9. Assumptions, Thông tin còn thiếu & Câu hỏi cần Human xác nhận

Các mục dưới đây **chưa được chốt tường minh** trong bộ tài liệu Day 2 và được đánh dấu **Cần xác nhận** (không tự ý coi là Business Rule đã chốt):

1. **[Cần xác nhận — OQ-T1-01] Quy tắc `doctorId = null` (chỉ chọn `specializationId`):**
   - *Thiếu gì:* `step_5_2` §2.5 mục 1 đặt câu hỏi mở về việc khi bệnh nhân chỉ chọn `specializationId` (không chọn `doctorId`), kiểm tra slot `available` (`AC-01.2`) và chặn trùng (`AC-01.3`) có áp dụng trên toàn bộ bác sĩ thuộc chuyên khoa đó không?
   - *Giả định triển khai tạm cho `TASK-01` (nếu Human đồng ý):* Khi `doctorId` là `null`, tìm slot `available` của **tất cả bác sĩ thuộc `specializationId`** trong `preferredDate`, và kiểm tra trùng đăng ký trên khóa `(patient_id, specialization_id, doctor_id IS NULL, preferred_date)`.
2. **[Cần xác nhận — OQ-T1-02] Tiêu chí kiểm tra trùng giờ (`BR#2`, `AC-01.4`) khi đăng ký theo ngày:**
   - *Thiếu gì:* `US-01` & `AC-01.4` nêu *"đã có lịch hoạt động trùng giờ (BR#2)"*, nhưng schema `waiting_list_entries` ở `step_4` chỉ liệt kê `preferred_date` mà chưa liệt kê rõ cột khung giờ (`preferred_start_time`, `preferred_end_time`).
   - *Giả định triển khai tạm cho `TASK-01`:* Bổ sung 2 cột tùy chọn `preferred_start_time` / `preferred_end_time`. Nếu bệnh nhân cung cấp khung giờ: kiểm tra giao khoảng thời gian (`a.start_time < req.end_time AND a.end_time > req.start_time`) trên cùng ngày; nếu bệnh nhân **không** cung cấp khung giờ và **không** truyền `replaceAppointmentId`: kiểm tra nếu bệnh nhân đã có lịch hoạt động (`booked/confirmed`) trong cùng `preferredDate` với cùng bác sĩ/chuyên khoa (hoặc theo cấu hình chặt toàn ngày) thì báo xung đột `409` và gợi ý truyền `replaceAppointmentId` nếu muốn chờ đổi sang khung giờ sớm hơn.
3. **[Cần xác nhận — OQ-T1-03] Quy tắc xác định "slot sớm hơn lịch hiện tại" cho `replaceAppointmentId` (`Q9`, `AC-01.4`):**
   - *Thiếu gì:* Tài liệu chưa quy định nếu bệnh nhân truyền `replaceAppointmentId` có ngày khám `2026-12-10` nhưng lại đăng ký `preferredDate = 2026-12-15` (muộn hơn) thì có bị từ chối `400` không, và có bắt buộc cùng chuyên khoa không?
   - *Giả định triển khai tạm cho `TASK-01`:* Yêu cầu lịch `replaceAppointmentId` phải ở trạng thái `booked` hoặc `confirmed`, thuộc đúng bệnh nhân (`BR#9`), và `preferredDate <= replaceAppointment.date` (nếu cùng ngày và có khung giờ thì `preferredStartTime < replaceAppointment.startTime`); nếu không thỏa trả `HTTP 400`.
4. **[Cần xác nhận — OQ-T1-04] Kiểu khóa chính `id` của `waiting_list_entries` (Integer `serial` vs `UUID`):**
   - *Thiếu gì:* `step_5_1 (R-SEC-01)` đề xuất dùng UUIDv4 + `sequence_no`, trong khi toàn bộ 6 bảng MedBook hiện tại dùng `serial primary key` và `pg` không yêu cầu extension `pgcrypto`.
   - *Giả định triển khai tạm cho `TASK-01`:* Dùng `serial primary key` để tương thích 100% với `migrate.js` hiện có (và vẫn kiểm tra chặt quyền sở hữu `patient_id` ở tầng service); có thể nâng cấp thêm cột `public_id uuid` ở bước bảo mật sau nếu Human yêu cầu.
5. **[Cần xác nhận — OQ-T1-05] Múi giờ chuẩn của bệnh viện (`HT-GAP-23`):**
   - *Thiếu gì:* Chưa có tài liệu chốt múi giờ so sánh `preferredDate >= hôm nay`.
   - *Giả định triển khai tạm:* Dùng biến môi trường `APP_TIMEZONE` mặc định `Asia/Ho_Chi_Minh`.

---

## 10. Human Review Checklist (Bước 1)

- [x] Task Context bám đúng `TASK-01` (`POST /api/waiting-list`, `US-01`).
- [x] Không đưa vào các thông tin ngoài phạm vi (như Outbox Worker, SMS retry, Sweeper, Staff UI).
- [x] `US-01`, `AC-01.1`–`AC-01.4` và các Business Rules (`BR#1`, `BR#2`, `BR#7`, `BR#9`, `BR#12`, `Q1`, `Q9`, `Q10`) đã được xác định đầy đủ.
- [x] Đã xác định đúng module, service, repository và API cần tái sử dụng hoặc mở rộng.
- [x] Ưu tiên tái sử dụng `demoAuth`, `requireRole`, `httpError`, `pool`, `slotSelect`.
- [x] Data entity, DTO và trạng thái nhất quán với Business Rules (`Q10` ẩn `priority`) và API Contract.
- [x] Không đề xuất thay đổi vượt phạm vi `TASK-01`.
- [x] Coding conventions khớp 100% `.eslintrc.json` và 8 nguyên tắc trong `10-nguyen-tac-va-rang-buoc.md`.
- [x] Đã nhận diện đầy đủ dependencies và technical risks (`HT-GAP-03/06/07/11/23`, race condition `23505`, BOLA).
- [x] Mọi giả định/điểm chưa chốt đã được đánh dấu rõ **Cần xác nhận** (`OQ-T1-01` → `OQ-T1-05`).
- [x] Đủ điều kiện chuyển sang **Bước 2: AI-Assisted Coding**.
