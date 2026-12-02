# Bước 3: Unit Test Report — TASK-01 (Đăng ký danh sách chờ cho Bệnh nhân)

> **File kiểm thử:** `medbook/tests/waitingList.unit.test.js`  
> **Framework:** Node.js built-in test runner (`node:test` + `node:assert/strict` — tuân thủ `Nguyên tắc II`, không thêm dependency)  
> **Nguyên tắc:** Kiểm thử tập trung vào **hành vi nghiệp vụ (behavior)** theo `AC-01.1` → `AC-01.4` và `BR#1`, `BR#2`, `BR#7`, `BR#9`, `Q1`, `Q9`, `Q10`; không kiểm thử chi tiết cài đặt nội bộ.

---

## 1. Kết quả thực thi Unit Tests (Lần chạy Bước 3)

- **Lệnh thực thi:** `node --test medbook/tests/waitingList.unit.test.js` (Node.js `v18.20.2`)
- **Kết quả:** **18 / 18 PASS** · **0 FAIL** · **0 SKIPPED** · Thời gian chạy: `143.90 ms`
- **Kiểm tra cú pháp (`node --check`):** 9/9 file nguồn (`migrate.js`, `validate.js`, `doctorRepository.js`, `slotRepository.js`, `appointmentRepository.js`, `waitingListRepository.js`, `waitingListService.js`, `waitingList.routes.js`, `server.js`) **PASS** (`exit code 0`).

---

## 2. Danh sách Test Scenarios đã kiểm thử

| Test ID | Scenario được kiểm thử | AC / BR liên quan | Expected Behavior | Dependencies Mocked | Kết quả |
|---|---|---|---|---|---|
| **TC-01** | Đăng ký chờ theo `doctorId` khi hết slot trống | `AC-01.1`, `Q1`, `Q10` | Tạo bản ghi `priority = "normal"`, `status = "waiting"`, trả `201`, DTO **ẩn** `priority` và `declineCount`. | `doctorRepo`, `slotRepo`, `appointmentRepo`, `waitingListRepo`, `nowProvider` | **PASS** |
| **TC-02** | Đăng ký chờ chỉ theo `specializationId` (`doctorId = null`) | `AC-01.1`, `OQ-T1-01` | Tạo bản ghi `doctorId: null`, `specializationId: 10`, trả `201`. | 4 repositories + `nowProvider` | **PASS** |
| **TC-03** | Còn `>= 1` slot `available` cho mục tiêu & ngày khám | `AC-01.2`, `BR#7` | Không gọi `createEntry`, trả `200`, `action: "redirect_to_booking"`, `bookingEndpoint: "/api/appointments"`, kèm `availableSlots`. | `slotRepo` trả 1 slot `available` | **PASS** |
| **TC-04** | Ngày khám nằm trong quá khứ (`preferredDate < today`) | `AC-01.3` | Từ chối `400` ("Ngày khám không được nằm trong quá khứ"), không tạo bản ghi. | `nowProvider` cố định `2026-12-02` | **PASS** |
| **TC-05** | Ngày sai định dạng (`"abc"`) hoặc không tồn tại (`"2026-02-31"`) | `AC-01.3`, `HT-GAP-05` | Từ chối `400`, chặn trước khi chạm DB (tránh `500` lộ SQL). | `nowProvider` | **PASS** |
| **TC-06** | Thiếu cả `doctorId` và `specializationId` | `AC-01.3` | Từ chối `400` ("Cần chọn bác sĩ hoặc chuyên khoa"). | 4 repositories | **PASS** |
| **TC-07** | `doctorId` không phải số nguyên dương (`"1abc"`, `0`, `-2`, `1.5`) | `AC-01.3`, `HT-GAP-11` | Từ chối `400` ("doctorId không hợp lệ"). | 4 repositories | **PASS** |
| **TC-08** | Gửi cả `doctorId` và `specializationId` không khớp nhau | `AC-01.3`, `BR#1` | Từ chối `400` ("Bác sĩ không thuộc chuyên khoa đã chọn"). | `doctorRepo` | **PASS** |
| **TC-09** | `doctorId` hoặc `specializationId` không tồn tại | `AC-01.3` | Từ chối `404` ("Không tìm thấy bác sĩ" / "Không tìm thấy chuyên khoa"). | `doctorRepo` trả `null` | **PASS** |
| **TC-10** | Khung giờ tùy chọn thiếu 1 đầu hoặc `end <= start` | `AC-01.3` | Từ chối `400` với thông báo tiếng Việt cụ thể. | 4 repositories | **PASS** |
| **TC-11** | Trùng bản ghi `waiting` cùng mục tiêu & ngày khám | `AC-01.3` | Từ chối `409` ("Bạn đã đăng ký danh sách chờ..."), không gọi `createEntry`. | `waitingListRepo.findActiveDuplicate` | **PASS** |
| **TC-12** | Race condition chạm unique index PostgreSQL (`code = "23505"`) | `AC-01.3`, `Nguyên tắc V` | Ánh xạ sạch sang `409` tiếng Việt, không lộ tên constraint SQL (`HT-GAP-06`). | `waitingListRepo.createEntry` ném PG `23505` | **PASS** |
| **TC-13** | Bệnh nhân đã có lịch hoạt động (`booked/confirmed`) trùng giờ | `AC-01.4`, `BR#2` | Từ chối `409` ("Bạn đã có lịch hẹn hoạt động trùng thời gian này"), không tạo bản ghi. | `appointmentRepo.findActiveConflictsForPatient` | **PASS** |
| **TC-14** | Chờ slot sớm hơn lịch hiện tại gắn `replaceAppointmentId` hợp lệ | `AC-01.4`, `Q9` | Loại trừ `replaceAppointmentId` khỏi kiểm tra trùng giờ, tạo bản ghi `201` gắn `replaceAppointmentId`. | `appointmentRepo.findDetailedById` | **PASS** |
| **TC-15** | `replaceAppointmentId` thuộc về bệnh nhân khác (BOLA) | `AC-01.4`, `BR#9`, `R-SEC-01` | Từ chối `403` ("Không đủ quyền thao tác trên lịch hẹn này") tại tầng service. | `appointmentRepo.findDetailedById` (`patientId: 99`) | **PASS** |
| **TC-16** | `replaceAppointmentId` đã `cancelled` (`409`) hoặc ngày chờ muộn hơn lịch cũ (`400`) | `AC-01.4`, `Q9` | Từ chối đúng mã `409` và `400`. | `appointmentRepo.findDetailedById` | **PASS** |
| **TC-17** | Client cố chèn `priority: "high"` để tự nâng ưu tiên | `Q10`, `R-SEC-02` | Service vẫn lưu `priority = "normal"` và không trả `priority` về client. | 4 repositories | **PASS** |
| **TC-18** | Tài khoản không gắn hồ sơ bệnh nhân (`patientId = null`) | `BR#9` | Từ chối `403`. | 4 repositories | **PASS** |

---

## 3. Độ bao phủ Business Rules & Acceptance Criteria

| Mã yêu cầu | Test Cases bao phủ | Mức bao phủ (Unit Level) |
|---|---|---|
| **AC-01.1** (Happy Path) | `TC-01`, `TC-02` | Đầy đủ |
| **AC-01.2** (Alternative — Redirect) | `TC-03` | Đầy đủ |
| **AC-01.3** (Exception — 400/404/409) | `TC-04` → `TC-12` | Đầy đủ |
| **AC-01.4** (Conflict — BR#2 & Q9) | `TC-13` → `TC-16` | Đầy đủ |
| **BR#1, BR#2, BR#7, BR#9, Q1, Q9, Q10** | `TC-01`, `TC-03`, `TC-08`, `TC-13`, `TC-14`, `TC-15`, `TC-17`, `TC-18` | Đầy đủ ở tầng Service |

---

## 4. Các Dependency được Mock

Toàn bộ Unit Test chạy cách ly hoàn toàn khỏi mạng và cơ sở dữ liệu thông qua cơ chế Dependency Injection (`createWaitingListService`):
- `doctorRepository`: mock `findDoctorById`, `findSpecializationById`
- `slotRepository`: mock `listAvailableByTarget`
- `appointmentRepository`: mock `findDetailedById`, `findActiveConflictsForPatient`
- `waitingListRepository`: mock `findActiveDuplicate`, `createEntry`
- `nowProvider`: cố định mốc thời gian `2026-12-02T09:00:00+07:00` để kết quả tất định 100%

---

## 5. Những trường hợp chưa được bao phủ hoặc hạn chế

1. **Chưa kiểm thử lớp HTTP/Express (`waitingList.routes.js` + `demoAuth` + `requireRole`):** Do môi trường máy hiện tại chưa cài `node_modules` (`express`, `pg`) và chưa có PostgreSQL chạy, các test tích hợp HTTP (`401` thiếu header, `403` vai trò `staff`, JSON body lỗi cú pháp) sẽ được bao phủ tại giai đoạn API/Integration Testing (Activity 2).
2. **Chưa kiểm thử câu lệnh SQL thực tế trên PostgreSQL 16:** Các truy vấn trong `waitingListRepository.js`, `slotRepository.js`, `appointmentRepository.js` và ràng buộc partial unique index `one_active_waiting_entry_per_patient_target` cần được kiểm chứng bằng Integration & Concurrency Test (2 request `POST /api/waiting-list` đồng thời) trên PostgreSQL thật ở Activity 2.
3. **Chưa chạy lại 14 test cũ (`medbook/tests/api.test.js`):** Do thiếu `node_modules` và PostgreSQL trên máy cục bộ; cần chạy `npm ci && npm test && npm run lint` trong môi trường Docker/PostgreSQL để xác nhận hồi quy cuối cùng (xem mục Rủi ro trong Quality Gate).
4. **Trường hợp biên cùng ngày hôm nay (`preferredDate === today`) nhưng khung giờ `preferredEndTime` đã qua giờ hiện tại:** Chưa có kiểm tra và test case — sẽ được rà soát ở **Bước 4: AI-Assisted Code Review**.

---

## 6. Human Review Checklist (Bước 3)

- [x] Các Unit Tests kiểm chứng đúng hành vi nghiệp vụ (`AC-01.1`–`AC-01.4`) thay vì chi tiết cài đặt.
- [x] Toàn bộ Business Rules trọng yếu của `TASK-01` đã có test bảo vệ.
- [x] Không có test nằm ngoài phạm vi `TASK-01`.
- [x] Đã ghi nhận trung thực phạm vi chưa kiểm thử (HTTP layer, SQL/PostgreSQL thật, 14 integration tests cũ).
- [x] Sẵn sàng chuyển sang **Bước 4: AI-Assisted Code Review**.
