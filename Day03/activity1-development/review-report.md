# Bước 4: Code Review Report — TASK-01 (Đăng ký danh sách chờ cho Bệnh nhân)

> **Vai trò Reviewer:** Senior Full-Stack Software Engineer  
> **Đối tượng review:** Source Code (`migrate.js`, `validate.js`, `doctorRepository.js`, `slotRepository.js`, `appointmentRepository.js`, `waitingListRepository.js`, `waitingListService.js`, `waitingList.routes.js`, `server.js`) và Unit Tests (`medbook/tests/waitingList.unit.test.js`).  
> **Nguyên tắc:** AI đề xuất các vấn đề có ảnh hưởng đáng kể; Human đánh giá và quyết định chấp nhận, điều chỉnh hoặc từ chối trước khi sửa mã nguồn.

---

## 1. Các Issue quan trọng được phát hiện

| Issue ID | Khía cạnh | Vị trí | Mức độ | Mô tả vấn đề & Tác động | Đề xuất cải thiện |
|---|---|---|---|---|---|
| **CR-01** | Functional Correctness (`AC-01.3`, `HT-GAP-23`) | `medbook/src/services/waitingListService.js` (`registerForPatient`, kiểm tra ngày/giờ) | **Major** | Chỉ kiểm tra `normalizedDate < today`, bỏ sót trường hợp bệnh nhân đăng ký trong **ngày hôm nay** (`normalizedDate === today`) với khung giờ `preferredEndTime <= currentTime` (ví dụ 14:00 nhưng đăng ký chờ 08:00–09:00 cùng ngày). **Tác động:** Tạo bản ghi chờ cho khung giờ đã qua, không bao giờ có thể khớp slot hợp lệ. | Bổ sung `formatTimeInTimezone(date, timeZone)` trong `validate.js`; từ chối `HTTP 400` ("Khung giờ khám mong muốn đã trôi qua") khi `normalizedDate === today && normalizedEndTime <= currentTime`. |
| **CR-02** | Reliability & Security (`HT-GAP-06`, `Nguyên tắc VI`) | `medbook/src/services/waitingListService.js` (`try/catch` quanh `createEntry`) & `server.js:38-42` | **Major** | `server.js` hiện trả nguyên `error.message` trên lỗi 500 (`HT-GAP-06`). `waitingListService.js` mới chỉ bắt mã lỗi PostgreSQL `23505`; nếu xảy ra lỗi khóa ngoại đồng thời (`23503`) hoặc lỗi DB bất ngờ sẽ lộ tên bảng/constraint SQL cho client. **Tác động:** Lộ cấu trúc cơ sở dữ liệu và vi phạm quy chuẩn thông báo lỗi tiếng Việt. | Trong `waitingListService.js`, ánh xạ `23503` sang `409` ("Dữ liệu tham chiếu không còn hợp lệ, vui lòng thử lại") và bọc mọi lỗi không có `statusCode` sang `500` với thông điệp tiếng Việt an toàn. Không đụng vào error handler cũ của `server.js` để bảo toàn hợp đồng cũ. |
| **CR-03** | Functional Correctness (`AC-01.2`, `HT-GAP-04`) | `medbook/src/repositories/slotRepository.js` (`listAvailableByTarget`) & `waitingListService.js` | **Major** | Khi `preferredDate === today`, `listAvailableByTarget` chỉ lọc `s.status = 'available' and s.date = $1`, có thể trả về cả các slot sáng sớm hôm nay đã quá giờ nhưng vẫn đang ở trạng thái `'available'` trong DB. **Tác động:** Chuyển hướng nhầm bệnh nhân đi đặt một slot đã qua giờ (`AC-01.2`). | Bổ sung tham số tùy chọn `minStartTime` vào `slotRepository.listAvailableByTarget` (`and s.start_time > $N::time`), chỉ truyền `currentTime` khi `normalizedDate === today`. |
| **CR-04** | Unit Test Quality | `medbook/tests/waitingList.unit.test.js` | **Minor** | Chưa có test kiểm chứng các nhánh biên vừa phát hiện: khung giờ đã qua trong ngày hôm nay (`CR-01`), lỗi PostgreSQL `23503` & lỗi DB lạ không lộ SQL (`CR-02`), và tham số `minStartTime` cho hôm nay vs tương lai (`CR-03`). | Bổ sung 4 test case mới (`TC-19` → `TC-22`) xác minh hành vi sau khi sửa. |
| **CR-05** | Security (`R-SEC-01`) | `medbook/src/db/migrate.js` (`waiting_list_entries.id`) | **Minor** | `waiting_list_entries` đang dùng `serial primary key` (số tăng tuần tự) thay vì `UUIDv4` như gợi ý ở `step_5_1 (R-SEC-01)`. **Tác động:** Có thể đoán mã số nếu sau này mở endpoint theo `:id` mà quên kiểm quyền sở hữu. | Đề xuất chuyển sang `UUIDv4` + `sequence_no`. |

---

## 2. Human Decision (Quyết định của Nhóm)

| Issue ID | Mức độ | Quyết định | Lý do quyết định |
|---|---|---|---|
| **CR-01** | Major | **Chấp nhận — Fix Now** | Lỗi nghiệp vụ thực tế, ảnh hưởng trực tiếp `AC-01.3` và rất gọn để xử lý ngay. |
| **CR-02** | Major | **Chấp nhận — Fix Now** | Khắc phục trực tiếp rủi ro lộ lỗi SQL (`HT-GAP-06`) cho endpoint mới mà không chạm vào handler cũ của 16 API hiện hữu. |
| **CR-03** | Major | **Chấp nhận — Fix Now** | Tránh chuyển hướng bệnh nhân sang slot đã quá giờ trong ngày hôm nay (`AC-01.2`). |
| **CR-04** | Minor | **Chấp nhận — Fix Now** | Đảm bảo mọi lỗi sửa ở Code Review đều có Unit Test bảo vệ chống tái diễn. |
| **CR-05** | Minor | **Từ chối trong `TASK-01` (Defer)** | Vượt phạm vi `TASK-01`: `POST /api/waiting-list` chưa mở endpoint truy vấn theo `:id` (`TASK-08`), toàn bộ 6 bảng MedBook hiện dùng `serial`, và quyết định này đã được mở thành `OQ-T1-04` để chốt đồng bộ với `reschedule_offers` ở `TASK-04`/`TASK-08`. Kiểm tra quyền sở hữu tại service (`BR#9`) đã bảo vệ lớp logic hiện tại. |

---

## 3. Các Issue đã xử lý & Các Issue chưa xử lý

### Đã xử lý (4/5 issues — 100% Critical/Major)
- **CR-01:** Đã thêm `formatTimeInTimezone` tại `medbook/src/utils/validate.js` và kiểm tra `normalizedDate === today && normalizedEndTime <= currentTime` tại `medbook/src/services/waitingListService.js`.
- **CR-02:** Đã bổ sung xử lý mã lỗi PG `23503` → `HTTP 409` và bọc lỗi không xác định → `HTTP 500` tiếng Việt an toàn tại `medbook/src/services/waitingListService.js`.
- **CR-03:** Đã thêm tham số `minStartTime` vào `slotRepository.listAvailableByTarget` (`medbook/src/repositories/slotRepository.js`) và truyền `currentTime` khi `normalizedDate === today`.
- **CR-04:** Đã bổ sung 4 Unit Test (`TC-19`, `TC-20`, `TC-21`, `TC-22`) vào `medbook/tests/waitingList.unit.test.js`.

### Chưa xử lý / Hoãn có chủ đích (1/5 issues — 0 Critical, 0 Major)
- **CR-05 (`Minor`):** Chuyển khóa chính sang UUIDv4 — hoãn sang `TASK-04`/`TASK-08` sau khi Tech Lead chốt `OQ-T1-04`.

---

## 4. Kết quả chạy lại Unit Tests sau khi sửa

- **Lệnh:** `node --test medbook/tests/waitingList.unit.test.js` (Node.js `v18.20.2`)
- **Kiểm tra cú pháp (`node --check`):** Toàn bộ các file đã chỉnh sửa **PASS**.
- **Kết quả Unit Tests:** **22 / 22 PASS** · **0 FAIL** · Thời gian chạy: `89.25 ms` (tăng từ 18 lên 22 test case; không phát sinh regression).
- **Tổng hợp kiểm tra tuân thủ 8 nguyên tắc (`10-nguyen-tac-va-rang-buoc.md`):**
  - Nguyên tắc I (Không phá 16 endpoint cũ): **Đạt** (chỉ thêm route/hàm mới; cần xác nhận lại bằng chạy 14 integration test trên PostgreSQL ở QA).
  - Nguyên tắc II (Không thêm runtime dependency): **Đạt** (`package.json` giữ nguyên `express` + `pg`).
  - Nguyên tắc III (Phân lớp route → service → repository, service không gọi service): **Đạt**.
  - Nguyên tắc IV (SQL thuần tham số hóa `$1..$N`, không ORM): **Đạt**.
  - Nguyên tắc V (Partial unique index phòng thủ đồng thời): **Đạt** (`one_active_waiting_entry_per_patient_target`).

---

## 5. Rủi ro còn lại cần lưu ý cho QA (Activity 2)

1. **Chưa thực thi Integration Tests trên PostgreSQL 16 & Express thật:** Do môi trường phát triển cục bộ không có `node_modules` và PostgreSQL đang chạy, nhóm QA cần chạy `npm ci && npm run db:migrate && npm run db:seed && npm test && npm run lint` trong Docker/CI để xác nhận:
   - 14 test tích hợp cũ (`tests/api.test.js`) vẫn xanh 100%.
   - Câu lệnh SQL mới và partial unique index `one_active_waiting_entry_per_patient_target` hoạt động chính xác dưới 2 request `POST /api/waiting-list` gửi đồng thời.
   - Middleware `demoAuth` (`401`) và `requireRole("patient")` (`403` cho `staff`) chặn đúng tại tầng HTTP.
2. **5 Open Questions (`OQ-T1-01` → `OQ-T1-05`)** đang vận hành theo giả định tạm hợp lý (đã ghi nhận rõ ở `development-context.md` và `coding-log.md`) cần stakeholder xác nhận trước khi release production.
