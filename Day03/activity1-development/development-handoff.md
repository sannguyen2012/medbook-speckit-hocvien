# Bước 5: Development Quality Gate & Handoff — TASK-01

> **Vai trò đánh giá:** Technical Lead (MedBook)  
> **Task ID:** `TASK-01` — Đăng ký danh sách chờ cho Bệnh nhân (`POST /api/waiting-list`, `US-01`)  
> **Development Package (đầu vào cho Activity 2 — QA):**
> 1. `Day03/activity1-development/task-plan.md`
> 2. `Day03/activity1-development/development-context.md`
> 3. `Day03/activity1-development/coding-log.md`
> 4. `Day03/activity1-development/api-specification.md`
> 5. `Day03/activity1-development/unit-test-report.md`
> 6. `Day03/activity1-development/review-report.md`
> 7. `Day03/activity1-development/development-handoff.md` *(file này)*

---

## 1. Coding Task đã thực hiện & Các thành phần chính đã thay đổi

- **Phạm vi thực hiện:** Hiện thực hoàn chỉnh luồng backend cho `US-01` (`POST /api/waiting-list`) gồm DDL migration, tầng repository (SQL tham số hóa), tầng service (nghiệp vụ, quyền sở hữu, ẩn `priority`), tầng route và bộ Unit Tests theo hành vi.
- **File tạo mới:**
  - `medbook/src/repositories/waitingListRepository.js`
  - `medbook/src/services/waitingListService.js`
  - `medbook/src/routes/waitingList.routes.js`
  - `medbook/tests/waitingList.unit.test.js`
- **File mở rộng (giữ nguyên tương thích ngược 100%):**
  - `medbook/src/db/migrate.js` (bảng `waiting_list_entries` + 2 index)
  - `medbook/src/utils/validate.js` (bộ validator chặt cho ngày/giờ/ID dương)
  - `medbook/src/repositories/doctorRepository.js` (`findDoctorById`, `findSpecializationById`)
  - `medbook/src/repositories/slotRepository.js` (`listAvailableByTarget` có `minStartTime`)
  - `medbook/src/repositories/appointmentRepository.js` (`findActiveConflictsForPatient`)
  - `medbook/server.js` (mount `waitingListRoutes` dưới `/api`)

---

## 2. Business Rules & Acceptance Criteria đã hiện thực

- **Acceptance Criteria:**
  - `AC-01.1` (Happy Path — `201 Created`, `priority='normal'`, `status='waiting'`, ẩn `priority`): **Đã hiện thực & kiểm chứng Unit Test (`TC-01`, `TC-02`)**.
  - `AC-01.2` (Alternative — `200 OK` redirect kèm `availableSlots` nếu còn slot `available` chưa qua giờ): **Đã hiện thực & kiểm chứng (`TC-03`, `TC-21`, `TC-22`)**.
  - `AC-01.3` (Exception — `400` dữ liệu/ngày/giờ sai hoặc quá khứ, `404` không tồn tại, `409` trùng đăng ký kể cả race condition PG `23505`): **Đã hiện thực & kiểm chứng (`TC-04` → `TC-12`, `TC-19`, `TC-20`)**.
  - `AC-01.4` (Conflict — `409` trùng giờ `BR#2`, hoặc `201` gắn `replaceAppointmentId` theo `Q9` kèm kiểm quyền sở hữu `BR#9`): **Đã hiện thực & kiểm chứng (`TC-13` → `TC-16`)**.
- **Business Rules tuân thủ:** `BR#1`, `BR#2`, `BR#7`, `BR#9`, `BR#12`, `Q1`, `Q9`, `Q10` và 8 nguyên tắc trong `10-nguyen-tac-va-rang-buoc.md`.

---

## 3. Đánh giá Quality Gate theo 6 Tiêu chí bắt buộc

| # | Tiêu chí Quality Gate | Kết quả | Bằng chứng kiểm chứng |
|---|---|---|---|
| 1 | **Coding task được thực hiện đúng phạm vi** | **Đạt** | Toàn bộ thay đổi chỉ phục vụ `TASK-01` (`US-01` / `POST /api/waiting-list`); không mở rộng sang Outbox Worker, Matching Engine, UI (`TASK-02`–`TASK-08`), không thêm runtime dependency (`package.json` không đổi), từ chối mở rộng scope UUID (`CR-05`). |
| 2 | **Business Rules và Acceptance Criteria liên quan đã được hiện thực** | **Đạt** | 4/4 AC (`AC-01.1`–`01.4`) và 8 BR/Q (`BR#1`, `BR#2`, `BR#7`, `BR#9`, `BR#12`, `Q1`, `Q9`, `Q10`) có vị trí hiện thực rõ ràng trong `coding-log.md` và đặc tả hợp đồng trong `api-specification.md`. |
| 3 | **Unit Tests đã được thực thi và đạt yêu cầu** | **Đạt** | Thực thi thật qua `node --test medbook/tests/waitingList.unit.test.js` (Node v18.20.2): **22 / 22 PASS**, `0 FAIL`, `89.25 ms`; 9/9 file JS đạt `node --check`. |
| 4 | **Code Review đã hoàn thành** | **Đạt** | Hoàn tất rà soát 6 khía cạnh trong `review-report.md`, phát hiện 5 issue (`3 Major`, `2 Minor`), đã sửa triệt để 4 issue được chấp nhận (`CR-01` → `CR-04`), chạy lại test không có regression. |
| 5 | **Không còn Critical Issue chưa được xử lý** | **Đạt** | `0 Critical`, `0 Major` còn tồn đọng; chỉ còn `1 Minor` (`CR-05` — UUIDv4) được Human chủ động hoãn sang `TASK-04`/`TASK-08`. |
| 6 | **Các hạn chế, giả định và rủi ro còn lại đã được ghi nhận** | **Đạt** | Đã ghi nhận đầy đủ 5 Open Questions (`OQ-T1-01` → `OQ-T1-05`) và giới hạn môi trường (chưa chạy integration test trên PostgreSQL/Express thật & `npm run lint` do máy cục bộ chưa cài `node_modules`/Docker DB) để QA ưu tiên kiểm chứng ở Activity 2. |

---

## 4. Kết quả Unit Tests & Code Review (Tóm tắt)

- **Unit Tests:** Tăng từ `18/18 PASS` (Bước 3) lên **`22/22 PASS`** (sau Bước 4), bao phủ 100% kịch bản `AC-01.1`–`AC-01.4` và 4 test phòng vệ chống tái diễn sau review (`TC-19`–`TC-22`).
- **Code Review:** Sửa được 3 lỗi **Major** quan trọng (`CR-01` khung giờ quá khứ trong cùng ngày hôm nay; `CR-02` chống lộ thông báo lỗi SQL `HT-GAP-06` với mã PG `23503`/lỗi bất ngờ; `CR-03` lọc `minStartTime` không chuyển hướng sang slot đã qua giờ trong ngày hôm nay).

---

## 5. Known Issues, Giả định & Rủi ro còn lại cho QA (Activity 2)

1. **Ưu tiên kiểm thử Integration & API trên PostgreSQL 16 thật (Activity 2):**
   - Chạy `npm ci && npm run db:migrate && npm run db:seed && npm test && npm run lint` trong môi trường có Node.js + PostgreSQL để xác nhận **14 integration test cũ (`tests/api.test.js`) vẫn xanh** và ESLint sạch lỗi.
   - Kiểm thử HTTP thật cho `POST /api/waiting-list`: `401` (thiếu header), `403` (vai trò `staff`), `400` (JSON lỗi), `201` / `200` / `409`.
   - Kiểm thử **đồng thời (Concurrency Test)** gửi 2 request `POST /api/waiting-list` song song trên cùng bệnh nhân/bác sĩ/ngày để xác nhận partial unique index `one_active_waiting_entry_per_patient_target` trả đúng `[201, 409]`.
2. **Các điểm giả định cần Stakeholder chốt (`OQ-T1-01` → `OQ-T1-05`):**
   - Quy tắc `doctorId = null`, khung giờ tùy chọn `preferredStartTime/EndTime`, điều kiện "sớm hơn" của `replaceAppointmentId`, lộ trình nâng cấp `UUIDv4` (`CR-05`), và múi giờ `APP_TIMEZONE = Asia/Ho_Chi_Minh`.

---

## 6. Kết luận Quality Gate

- **Đề xuất của AI (Technical Lead):** **`PASS – Ready for QA`**
  - *Căn cứ:* 6/6 tiêu chí Quality Gate đều **Đạt**, 0 Critical/Major issue tồn đọng, 22/22 Unit Test hành vi đạt PASS, đầy đủ 7 artifact trong Development Package cho Activity 2, và đã bàn giao rõ danh sách mục QA cần kiểm thử tích hợp trên PostgreSQL thật.
- **Quyết định cuối cùng của Human:** **`[x] PASS – Ready for QA`** *(được phép bàn giao sang Activity 2: QA Strategy, API/Integration Testing & Release Readiness)*.

---

## 7. Deliverables — Tóm tắt Trình bày 5 Phút (Activity 1)

1. **Task thực hiện (1 phút):**
   - Phân rã tính năng thành **8 coding tasks** độc lập (`TASK-01` → `TASK-08`) với đồ thị phụ thuộc rõ ràng trong `task-plan.md`.
   - Chọn **`TASK-01` — Đăng ký danh sách chờ cho Bệnh nhân (`POST /api/waiting-list`, `US-01`)** vì đây là điểm khởi đầu không phụ thuộc task khác, có đủ 4 loại AC định lượng (`AC-01.1`–`01.4`) và phù hợp thời lượng 35 phút.
2. **Implementation Summary (1 phút):**
   - Tạo mới 3 module chuẩn phân lớp `route → service → repository` (`waitingList.routes.js`, `waitingListService.js`, `waitingListRepository.js`) và mở rộng tối thiểu `migrate.js`, `validate.js`, `doctorRepository.js`, `slotRepository.js`, `appointmentRepository.js`, `server.js`.
   - Bảo toàn 100% 16 endpoint hiện hữu, không thêm dependency runtime, dùng SQL thuần tham số hóa và partial unique index phòng thủ đồng thời ở PostgreSQL.
3. **Verification — Unit Tests & Code Review (1 phút):**
   - Xây dựng và chạy thật **22 Unit Test theo hành vi** bằng `node:test` (`22/22 PASS`, `89.25 ms`).
   - AI Code Review bắt được **3 lỗi Major thực tế** (`CR-01` khung giờ quá khứ trong ngày hôm nay, `CR-02` rò rỉ lỗi SQL `HT-GAP-06`, `CR-03` chuyển hướng nhầm vào slot đã qua giờ trong ngày hôm nay) và đã bổ sung 4 regression test bảo vệ.
4. **Human–AI Collaboration (1 phút):**
   - **AI làm tốt:** Truy xuất đúng ngữ cảnh từ Specification + codebase thật, sinh code sạch đúng phân lớp, viết Unit Test theo hành vi và phát hiện edge-case tinh vi trong Code Review.
   - **Human quyết định & kiểm soát:** Chọn phạm vi `TASK-01`, kiểm soát 5 giả định mở (`OQ-T1-01`–`05`), phê duyệt 4 bản sửa lỗi `CR-01`–`04` và **từ chối có chủ đích `CR-05` (đổi sang UUIDv4)** để không phình phạm vi task.
5. **Quality Gate Decision (1 phút):**
   - **Quyết định: `PASS – Ready for QA`** với đầy đủ 7 artifact trong `Day03/activity1-development/` và danh sách rõ ràng các hạng mục Integration/Concurrency Test trên PostgreSQL thật để nhóm QA tiếp nhận ở Activity 2.
