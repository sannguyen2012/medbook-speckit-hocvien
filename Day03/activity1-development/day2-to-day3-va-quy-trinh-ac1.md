# Cầu nối Day 2 → Day 3 & Quy trình thực hiện Activity 1 (AC1)

> **Dự án:** MedBook — *Dynamic Appointment Rescheduling & Waiting List Management*  
> **Phạm vi tài liệu:** Giải thích mạch liên kết từ sản phẩm Day 2 sang Day 3, và hướng dẫn chi tiết quy trình 6 bước (Bước 0 → Bước 5) nhóm đã thực hiện trong **Day 3 – Activity 1: AI-Assisted Development (`TASK-01`)**.

---

## 1. Bức tranh tổng thể: Từ Day 2 dẫn sang Day 3

Trong chuỗi workshop phát triển phần mềm cộng tác cùng AI (*Human–AI Collaboration*), **Day 2** trả lời câu hỏi *"Làm cái gì (What) và thiết kế ra sao (How at Architecture level)?"*, còn **Day 3** trả lời câu hỏi *"Biến đặc tả đó thành mã nguồn thật, kiểm thử và kiểm định chất lượng (Build & Verify) như thế nào?"*.

```mermaid
flowchart LR
    subgraph D2["DAY 2: Yêu cầu & Thiết kế Kiến trúc"]
        direction TB
        D2A["Activity 1: Requirement Engineering\n• 14 User Stories (7 Must Have)\n• 12 Business Rules + 12 Quyết định (Q1–Q12)\n• 13 AC định lượng (US-01, US-03, US-06)"]
        D2B["Activity 2: Architecture & System Design\n• Chọn Option B: Modular Monolith + Outbox (8.10/10)\n• 5 bảng mới + mở rộng slots (reserved)\n• Security/Reliability & Traceability Review"]
        D2A --> D2B
    end

    BRIDGE["AI-Ready Spec Package\n(~80% sẵn sàng)\n+ Codebase MedBook thật\n(Node/Express/PG, 8 nguyên tắc,\n16 APIs, danh mục HT-GAP)"]

    subgraph D3["DAY 3: Phát triển & Kiểm thử (Activity 1 → Activity 2)"]
        direction TB
        D3A["Activity 1: AI-Assisted Development\n• 6 bước (Bước 0 → Bước 5)\n• Thực hiện TASK-01 (POST /api/waiting-list)\n• 22/22 Unit Tests + AI Review + Quality Gate"]
        D3B["Activity 2: AI-Assisted QA & Release Readiness\n• Tiếp nhận 7 artifacts (Development Package)\n• API/Integration/Concurrency Test trên PG 16 thật\n• Đánh giá Release Readiness"]
        D3A -->|"PASS – Ready for QA\n(7 artifacts)"| D3B
    end

    D2 --> BRIDGE --> D3
```

### 1.1. Day 2 đã giải quyết và bàn giao được gì?

Tại Day 2 (`medbook/bai-nop/day2/`), nhóm đã hoàn tất 2 mảng nền tảng:

1. **Requirement Engineering (Activity 1 — Day 2):**
   - **Bài toán nghiệp vụ:** Khi bệnh nhân hủy lịch hoặc bác sĩ đổi lịch làm phát sinh khung giờ trống đột ngột, nhân viên đang phải rà soát danh sách chờ và gọi điện thủ công từng người.
   - **KPI mục tiêu (`Q11`):** Tỷ lệ lấp đầy slot hủy **≥ 70%**, thời gian phát đề xuất **≤ 2 phút**, giảm **≥ 50%** thời gian điều phối thủ công.
   - **Phạm vi đóng băng:** Phân rã thành **14 User Stories** (ưu tiên MoSCoW gồm **7 Must Have** cho MVP: `US-01`, `US-02`, `US-03`, `US-06`, `US-07`, `US-08`, `US-10`; kèm workaround cho `BR#4`), **12 Business Rules (`BR#1`–`BR#12`)**, **12 Quyết định nghiệp vụ đã duyệt (`Q1`–`Q12`)** và **13 Acceptance Criteria** chi tiết cho 3 luồng xương sống (`US-01`, `US-03`, `US-06`).

2. **Architecture & System Design (Activity 2 — Day 2):**
   - **Quyết định kiến trúc:** Sau khi chấm điểm 3 phương án, nhóm chọn **Option B — Event-Driven Modular Monolith + Transactional Outbox & Background Worker** (`8.10 / 10`, vượt Option A Sync Monolith `7.55` và Option C Microservices `5.95`) vì giữ trọn ACID transaction trên 1 PostgreSQL cho luồng hủy lịch cũ/đặt lịch mới nguyên tử (`Q9`), đồng thời tách biệt API cốt lõi khỏi lỗi gửi SMS/Email (`Q8`).
   - **Thiết kế dữ liệu & phòng thủ rủi ro:** Đề xuất 5 bảng mới (`waiting_list_entries`, `reschedule_offers`, `notifications`, `outbox_events`, `audit_logs`), mở rộng `slots` thêm trạng thái `reserved`, và áp dụng khóa dòng `FOR UPDATE` + Partial Unique Index để chống double-booking / race condition.

### 1.2. Tại sao cuối Day 2 chưa thể giao AI "code luôn" và Day 3 giải quyết ra sao?

Ở phần kết luận cuối Day 2 (`activity_2_deliverables_5_minute_presentation_ai_readiness.md`), nhóm đã đánh giá rất thẳng thắn: bộ tài liệu Day 2 mới đạt khoảng **80% AI-Ready** (*Ready for Detailed Spec*, chưa *Ready for Blind Code Generation*) do còn thiếu:
1. **Thông tin codebase thực tế của MedBook:** Tech stack cụ thể (`Node.js + Express 4 + PostgreSQL 16`, SQL thuần, không ORM), cấu trúc thư mục (`routes → services → repositories`), và 8 nguyên tắc bất biến (`medbook/context/boi-canh-chung/10-nguyen-tac-va-rang-buoc.md`).
2. **Các khoảng trống sẵn có trong code cũ (`08-khoang-trong.md`):** Codebase gốc chưa kiểm tra đặt trùng giờ (`HT-GAP-03`), lỗi 500 có thể trả nguyên thông báo SQL (`HT-GAP-06`), route cũ hay spread `req.body` (`HT-GAP-07`), validator `toInt` lỏng (`HT-GAP-11`), và lệch múi giờ UTC vs `UTC+7` (`HT-GAP-23`).
3. **Hợp đồng API & SQL DDL chi tiết + 5 câu hỏi mở (`OQ-T1-01` → `OQ-T1-05`).**

**Day 3 – Activity 1** chính là cầu nối lấp đầy 20% còn thiếu đó: kết hợp **Specification Package (Day 2)** với **Codebase thật của MedBook**, áp dụng quy trình phát triển có kiểm soát **Human-in-the-loop gồm 6 bước (Bước 0 → Bước 5)** để hiện thực hóa hoàn chỉnh 1 coding task độc lập (`TASK-01`), kiểm chứng bằng Unit Tests + AI Code Review, và đóng gói thành **Development Package (7 artifacts)** bàn giao cho nhóm QA ở **Activity 2**.

---

## 2. Quy trình thực hiện Activity 1 (AC1) — 6 bước chuẩn Human–AI Collaboration

Nguyên tắc xuyên suốt Activity 1:
> **AI hỗ trợ phân tích, chắt lọc ngữ cảnh, sinh mã, viết test và review — Human chịu trách nhiệm chốt phạm vi, kiểm soát giả định, phê duyệt chỉnh sửa và ký quyết định Quality Gate.**

### Bảng tóm tắt 6 bước thực hiện

| Bước | Tên bước | AI thực hiện | Human kiểm soát & quyết định | Output (`Day03/activity1-development/`) |
|---|---|---|---|---|
| **Bước 0** | Task Planning & Decomposition | Phân rã Spec Day 2 thành 8 coding tasks + sơ đồ phụ thuộc | Review ranh giới task, chốt chọn **`TASK-01`** phù hợp 35 phút | `task-plan.md` |
| **Bước 1** | Xây dựng Development Context | Chắt lọc đúng AC, BR, file cũ, rủi ro cho riêng `TASK-01` | Kiểm tra không phình scope; khoanh rõ 5 điểm `[Cần xác nhận]` (`OQ-T1-01..05`) | `development-context.md` |
| **Bước 2** | AI-Assisted Coding | Tạo mới 3 module + mở rộng 6 file theo đúng phân lớp & SQL thuần | Đối chiếu 8 nguyên tắc, đảm bảo 0 breaking changes & 0 dependency mới | `coding-log.md`, `api-specification.md` + 9 file code |
| **Bước 3** | AI-Assisted Unit Testing | Viết bộ test hành vi bằng `node:test` + Dependency Injection | Kiểm tra test bám AC/BR, chạy thực tế đạt **18/18 PASS**, ghi rõ giới hạn | `unit-test-report.md` + `waitingList.unit.test.js` |
| **Bước 4** | AI-Assisted Code Review | Rà soát 6 khía cạnh, phát hiện **5 issues** (`3 Major`, `2 Minor`) | Chốt **Fix Now 4 issue (`CR-01..04`)**, **Defer `CR-05` (UUIDv4)**; chạy lại **22/22 PASS** | `review-report.md` + code & test cập nhật |
| **Bước 5** | Development Quality Gate | Tổng hợp bằng chứng theo 6 tiêu chí bàn giao | Thẩm định rủi ro còn lại, ký chốt **`PASS – Ready for QA`** bàn giao Activity 2 | `development-handoff.md` |

---

## 3. Diễn giải chi tiết từng bước nhóm đã làm trong AC1

### Bước 0 — Task Planning & Decomposition (`task-plan.md`)
- **Mục tiêu:** Biến đặc tả lớn thành các mảnh công việc nhỏ, độc lập, có thứ tự phụ thuộc rõ ràng (chưa sinh code).
- **Kết quả phân rã:** Chia tính năng thành **8 Coding Tasks** chia làm 4 đợt triển khai:
  - *Đợt 1 (song song):* **`TASK-01`** (Đăng ký danh sách chờ cho bệnh nhân — `US-01`) và `TASK-03` (Mở rộng `slots.status = 'reserved'` + Outbox khi hủy lịch).
  - *Đợt 2:* `TASK-02` (Nhân viên thêm hàng chờ & gán ưu tiên) và `TASK-04` (Matching Engine & phát offer tuần tự).
  - *Đợt 3:* `TASK-05` (Accept/Decline nguyên tử + Timeout Sweeper) và `TASK-06` (Notification & Outbox Worker).
  - *Đợt 4:* `TASK-07` (UI tối thiểu + nhắc việc `BR#4`) và `TASK-08` (Bệnh nhân xem/tự hủy hàng chờ).
- **Lý do nhóm chọn `TASK-01` (`POST /api/waiting-list`, `US-01`):**
  1. **Không có phụ thuộc ngược (Zero upstream dependency):** Có thể code và test hoàn chỉnh ngay lập tức mà không cần đợi Outbox Worker hay SMS Provider.
  2. **Bộ AC đầy đủ và sắc nét nhất:** Bao gồm đủ 4 tình huống — Happy Path (`AC-01.1`, `201`), Alternative Redirect (`AC-01.2`, `200`), Exception (`AC-01.3`, `400/404/409`), và Conflict (`AC-01.4`, trùng giờ `BR#2` `409` / thay lịch `Q9` `201`).
  3. **Kiểm chứng tốt kỹ năng kiểm soát AI:** Đụng trực tiếp bảo mật (`BR#9` chống BOLA, `Q10` ẩn `priority`), concurrency (Partial Unique Index `23505`) và khắc phục 5 lỗ hổng của codebase cũ (`HT-GAP-03/05/06/07/11/23`).
  4. **Vừa khít 35 phút workshop** (độ phức tạp `Medium`).

### Bước 1 — Xây dựng Development Context (`development-context.md`)
- **Mục tiêu:** Cung cấp cho AI **đúng và đủ** ngữ cảnh cho `TASK-01`, tránh nhồi cả repo/spec gây nhiễu hoặc khiến AI tự bịa yêu cầu.
- **Những gì đã chắt lọc:**
  - Chỉ giữ lại `US-01`, `AC-01.1` → `AC-01.4` và 8 quy tắc liên quan (`BR#1`, `BR#2`, `BR#7`, `BR#9`, `BR#12`, `Q1`, `Q9`, `Q10`).
  - Liệt kê rõ thành phần **Reuse** (`demoAuth`, `requireRole`, `httpError`, `pool`, `slotSelect`), **Extend** (`migrate.js`, `validate.js`, `doctorRepository`, `slotRepository`, `appointmentRepository`, `server.js`) và **New** (`waitingListRepository`, `waitingListService`, `waitingList.routes`).
  - Xác định bảng `waiting_list_entries` cùng 2 index, trong đó có partial unique index `one_active_waiting_entry_per_patient_target` phòng thủ double-register.
  - **Kỷ luật Human-in-the-loop:** 5 điểm chưa chốt tường minh ở Day 2 được đánh dấu rõ **`[Cần xác nhận]` (`OQ-T1-01` → `OQ-T1-05`)**:
    1. `OQ-T1-01`: Luật khi bệnh nhân chỉ chọn chuyên khoa (`doctorId = null`).
    2. `OQ-T1-02`: Bổ sung khung giờ tùy chọn `preferredStartTime/EndTime` để kiểm tra `BR#2`.
    3. `OQ-T1-03`: Điều kiện xác định "sớm hơn" cho `replaceAppointmentId`.
    4. `OQ-T1-04`: Dùng khóa chính `serial` đồng bộ 6 bảng cũ hay `UUIDv4`.
    5. `OQ-T1-05`: Chuẩn múi giờ `APP_TIMEZONE = Asia/Ho_Chi_Minh`.

### Bước 2 — AI-Assisted Coding (`coding-log.md`, `api-specification.md`)
- **Mục tiêu:** Hiện thực mã nguồn sạch từ `development-context.md`, tuân thủ 8 nguyên tắc kiến trúc của MedBook.
- **Kết quả triển khai (9 file mã nguồn — tổng 17 file thay đổi tính cả docs & test):**
  - **Tạo mới 3 module chuẩn 3 lớp:**
    - `medbook/src/routes/waitingList.routes.js`: Gắn `demoAuth` + `requireRole("patient")`, trích xuất tường minh từng field từ `req.body` (không spread `...req.body` — khắc phục `HT-GAP-07`), trả `201` hoặc `200`.
    - `medbook/src/services/waitingListService.js`: Toàn bộ nghiệp vụ `AC-01.1`–`01.4`, ép cứng `priority = 'normal'`, xác thực chủ sở hữu `replaceAppointmentId` (`403` chống BOLA), hỗ trợ Dependency Injection (`createWaitingListService`) cho Unit Test, và `toPatientWaitingListDto` ẩn hoàn toàn `priority`/`declineCount` (`Q10`).
    - `medbook/src/repositories/waitingListRepository.js`: 100% SQL thuần tham số hóa (`$1..$N`).
  - **Mở rộng tối thiểu 6 file hiện có (0 breaking changes):** `migrate.js`, `validate.js` (thêm validator chặt `parsePositiveInt`, `parseIsoDate`, `parseTimeHHMM`, `formatDateInTimezone` mà không sửa hàm cũ), `doctorRepository.js`, `slotRepository.js`, `appointmentRepository.js`, `server.js`.
  - **Đóng gói hợp đồng API:** Xuất `api-specification.md` ghi rõ headers, request schema, response `201`/`200` và bảng mã lỗi `400/401/403/404/409` để QA sử dụng ngay ở Activity 2.

### Bước 3 — AI-Assisted Unit Testing (`unit-test-report.md`, `waitingList.unit.test.js`)
- **Mục tiêu:** Kiểm chứng **hành vi nghiệp vụ** (không test chi tiết nội bộ) bằng `node:test` + `node:assert/strict` (tuân thủ Nguyên tắc II — không thêm thư viện ngoài).
- **Cách làm:** Inject mock cho 4 repository và `nowProvider` cố định mốc `2026-12-02T09:00:00+07:00` để test chạy tất định 100%, không phụ thuộc DB hay đồng hồ máy.
- **Kết quả lần chạy đầu:** **18 / 18 PASS** (`143.90 ms`), 9/9 file nguồn đạt `node --check`.
- **Tính trung thực kỹ thuật:** Báo cáo chủ động ghi rõ 4 điểm chưa phủ ở tầng Unit Test (HTTP/Express middleware, SQL thực thi trên PostgreSQL 16 thật, 14 test tích hợp cũ do máy cục bộ chưa cài `node_modules`/PG, và 1 case biên cùng ngày hôm nay).

### Bước 4 — AI-Assisted Code Review (`review-report.md`)
- **Mục tiêu:** Để AI đóng vai Senior Reviewer soi lại toàn bộ code + unit test theo 6 khía cạnh, sau đó **Human đánh giá và quyết định sửa hay hoãn từng issue**.
- **5 Issues phát hiện được và Quyết định của Human:**
  - **`CR-01` (Major → Fix Now):** Mới check `preferredDate < today`, bỏ sót trường hợp đặt **cùng ngày hôm nay** nhưng khung giờ `preferredEndTime <= currentTime`. → *Đã thêm `formatTimeInTimezone` và chặn `400`.*
  - **`CR-02` (Major → Fix Now):** Mới bắt PG `23505`, nếu gặp lỗi khóa ngoại `23503` hoặc lỗi DB bất ngờ sẽ rơi vào `server.js` trả thẳng `error.message` lộ tên bảng SQL (`HT-GAP-06`). → *Đã ánh xạ `23503` → `409` và bọc lỗi lạ → `500` tiếng Việt an toàn.*
  - **`CR-03` (Major → Fix Now):** Khi kiểm tra slot trống để redirect (`AC-01.2`) trong ngày hôm nay, query có thể trả về cả slot sáng sớm đã qua giờ. → *Đã bổ sung `minStartTime` vào `slotRepository.listAvailableByTarget`.*
  - **`CR-04` (Minor → Fix Now):** Bổ sung 4 Unit Test (`TC-19` → `TC-22`) bảo vệ 3 lỗi Major vừa sửa chống tái diễn.
  - **`CR-05` (Minor → Defer có chủ đích):** Đề xuất đổi PK từ `serial` sang `UUIDv4`. **Human từ chối trong `TASK-01`** vì vượt phạm vi task (chưa mở endpoint theo `:id`, toàn bộ 6 bảng MedBook đang dùng `serial`, đã kiểm quyền sở hữu `BR#9` ở service) và đẩy sang `TASK-04`/`TASK-08` sau khi Tech Lead chốt `OQ-T1-04`.
- **Kết quả sau sửa:** Chạy lại `node --test medbook/tests/waitingList.unit.test.js` đạt **22 / 22 PASS** (`89.25 ms`, `0 FAIL`).

### Bước 5 — Development Quality Gate & Handoff (`development-handoff.md`)
- **Mục tiêu:** Đối chiếu toàn bộ bằng chứng theo **6 tiêu chí bắt buộc** trước khi chuyển sang Activity 2 (QA).
- **Kết quả đánh giá:** **6 / 6 tiêu chí ĐẠT** · `0 Critical` · `0 Major` tồn đọng · `22/22 Unit Tests PASS` · Đầy đủ **7 artifacts** trong `Day03/activity1-development/`.
- **Quyết định cuối cùng của Human:** **`PASS – Ready for QA`**, kèm danh mục bàn giao rõ ràng 3 ưu tiên kiểm thử cho QA trên môi trường Docker/PostgreSQL 16 thật:
  1. Chạy `npm ci && npm run db:migrate && npm run db:seed && npm test && npm run lint` xác nhận 14 test cũ xanh 100% và ESLint sạch.
  2. Kiểm thử lớp HTTP thật (`401` thiếu auth, `403` tài khoản `staff`, `400` malformed JSON).
  3. Kiểm thử đồng thời (Concurrency Test) bắn 2 request `POST /api/waiting-list` song song xác nhận partial unique index trả đúng `[201, 409]`.

---

## 4. Gợi ý xử lý câu hỏi Q&A thường gặp khi trình bày

1. **Hỏi:** *Máy chưa chạy PostgreSQL thật và chưa chạy lại 14 test cũ, sao nhóm vẫn quyết định `PASS – Ready for QA` mà không phải `FAIL`?*  
   **Đáp:** Vì phạm vi **Activity 1 (Development)** đánh giá 6 tiêu chí chất lượng của mã nguồn & Unit Test ở tầng developer (đúng scope, đủ AC/BR, 22/22 Unit Test hành vi PASS, Code Review sạch Critical/Major, và minh bạch rủi ro còn lại). Việc dựng môi trường Docker/PostgreSQL 16 để chạy API Test, Integration Test, Regression 14 test cũ và Concurrency Test chính là nhiệm vụ trọng tâm của **Activity 2 (QA)**. Việc ghi nhận minh bạch giới hạn môi trường trong `unit-test-report.md` và `development-handoff.md` thay vì "báo cáo xanh giả" là yếu tố then chốt giúp QA có checklist kiểm thử chính xác ngay khi nhận bàn giao.

2. **Hỏi:** *Điểm thể hiện rõ nhất vai trò của Human (chứ không phải phụ thuộc mù quáng vào AI) ở đâu?*  
   **Đáp:** Ở 3 điểm: (1) Không cho AI code lan sang UI/Outbox/Sweeper, khóa chặt phạm vi `TASK-01`; (2) Chặn AI tự bịa luật bằng cách tách riêng 5 điểm mở `OQ-T1-01..05`; và (3) Trong Code Review, chủ động **từ chối đề xuất `CR-05` (đổi sang UUIDv4)** của AI dù nghe rất "best practice" vì sẽ làm vỡ tính đồng bộ schema hiện tại và gây phình phạm vi task.

3. **Hỏi:** *Bài Day 2 liên kết với Day 3 cụ thể như thế nào?*  
   **Đáp:** Day 2 tạo ra "bản vẽ thiết kế và luật chơi" (14 US, 12 BR/Q, kiến trúc Option B, 80% AI-Ready). Sang Day 3, nhóm ghép bản vẽ đó với codebase thật (16 APIs, 8 nguyên tắc, danh sách lỗ hổng `HT-GAP`) để xây dựng `TASK-01` — biến lý thuyết kiến trúc Day 2 thành mã nguồn chạy được, có kiểm thử và sẵn sàng bàn giao QA.
