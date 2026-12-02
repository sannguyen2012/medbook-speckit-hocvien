# Bước 0: Task Planning & Decomposition — Dynamic Appointment Rescheduling & Waiting List Management

> **Vai trò:** Technical Lead (MedBook)  
> **Đầu vào:** AI-Ready Specification Package từ Day 2 (`medbook/bai-nop/day2/BusinessRules.md`, `UserStories.md`, `AcceptanceCriteria 2.md`, `PrioritizedBacklog.md`, `step_4_architecture_blueprint.md`, `step_5_1_security_and_reliability_review.md`, `step_5_2_requirement_traceability_review.md`) và Bối cảnh hệ thống hiện tại (`medbook/context/boi-canh-chung/`).  
> **Nguyên tắc:** Phân rã feature thành các coding tasks độc lập, có ranh giới rõ ràng và có thể triển khai/kiểm thử từng phần; không sinh mã nguồn ở bước này.

---

## 1. Danh sách Coding Tasks (MVP — Release 1)

| Task ID | Tên Coding Task | Mục tiêu của Task | User Story & AC liên quan | Thành phần chính bị ảnh hưởng | Phụ thuộc (Dependencies) | Ưu tiên | Độ phức tạp |
|---|---|---|---|---|---|---|---|
| **TASK-01** | **Đăng ký danh sách chờ cho Bệnh nhân (`POST /api/waiting-list`)** | Tạo schema bảng `waiting_list_entries` (kèm partial unique index chống đăng ký trùng), xây dựng tầng repository, service và REST API để bệnh nhân đăng ký danh sách chờ khi hết slot trống, chuyển hướng nếu còn slot `available`, kiểm tra trùng lịch (`BR#2`) và hỗ trợ gắn `replaceAppointmentId` (`Q9`), ẩn `priority` khỏi phản hồi bệnh nhân (`Q10`). | `US-01` (`AC-01.1`, `AC-01.2`, `AC-01.3`, `AC-01.4`) | **DB:** `src/db/migrate.js` (`waiting_list_entries`)<br>**Repo:** `waitingListRepository.js`, `slotRepository.js`, `appointmentRepository.js`, `doctorRepository.js`<br>**Service:** `waitingListService.js`<br>**API:** `waitingList.routes.js`, `server.js` | Không có (Task nền tảng đầu tiên) | **P0 (Must Have)** | **Medium** |
| **TASK-02** | **Quản lý danh sách chờ phía Nhân viên (`POST /api/staff/waiting-list`, `PATCH /api/staff/waiting-list/:id/priority`)** | Cho phép nhân viên y tế đăng ký hộ bệnh nhân qua quầy/điện thoại và cập nhật mức độ khẩn cấp (`normal/medium/high`) kèm ghi nhận kiểm toán (`audit_logs`). | `US-07`, `US-08` (`Q1`, `Q10`, `BR#9`) | **DB:** `audit_logs`<br>**Repo:** `waitingListRepository.js`, `auditLogRepository.js`<br>**Service:** `waitingListService.js`<br>**API:** `waitingList.routes.js` | `TASK-01` | **P0 (Must Have)** | **Low** |
| **TASK-03** | **Mở rộng Slot Reserved & Outbox Event khi Hủy lịch (`POST /api/appointments/:id/cancel`)** | Mở rộng trạng thái `slots.status` thêm `'reserved'` + `reserved_until`, tạo bảng `outbox_events`, mở rộng `cancelAppointment` ghi sự kiện `SlotReleased` trong cùng DB transaction và đảm bảo `POST /api/appointments` / `GET /api/slots/available` / `PUT /api/slots/:id` tôn trọng trạng thái `reserved`. | `US-06` (`AC-06.4`), `BR#7`, `BR#8`, `BR#11`, `Q7` | **DB:** `slots`, `outbox_events`<br>**Repo:** `slotRepository.js`, `outboxRepository.js`<br>**Service:** `appointmentService.js`, `slotService.js` | Không có (có thể song song `TASK-01`) | **P0 (Must Have)** | **Medium** |
| **TASK-04** | **Matching Engine & Phát Offer tuần tự (`GET /api/staff/slots/:id/candidates` & `MatchingOfferEngine`)** | Lọc ứng viên `waiting` khớp bác sĩ/chuyên khoa, không trùng giờ (`BR#2`), xếp hạng theo `priority DESC, created_at ASC, id ASC` (`Q1`, `Q5`), khóa slot `FOR UPDATE` sang `reserved` và tạo `reschedule_offers` ở trạng thái `dispatching` (bảo vệ bởi `one_active_offer_per_slot`). | `US-06` (`AC-06.1`, `AC-06.2`, `AC-06.3`, `AC-06.4`) | **DB:** `reschedule_offers`<br>**Repo:** `offerRepository.js`, `waitingListRepository.js`, `slotRepository.js`<br>**Service:** `matchingOfferService.js`<br>**API:** `offers.routes.js` | `TASK-01`, `TASK-03` | **P0 (Must Have)** | **High** |
| **TASK-05** | **Phản hồi Offer nguyên tử & Timeout Sweeper (`POST /api/offers/:id/accept`, `POST /api/offers/:id/decline`)** | Xử lý chấp nhận offer trong 1 ACID transaction (`bookFromOfferAtomic`: tạo lịch mới `booked`, hủy `replace_appointment_id`, đổi slot `booked`, `Idempotency-Key`, kiểm tra kép `NOW() <= expires_at`), xử lý từ chối (`decline_count` đạt 3 → `paused`), và Timeout Sweeper (`15/5 phút`). | `US-03` (`AC-03.1`, `AC-03.2`, `AC-03.3`, `AC-03.4`, `AC-03.5`), `Q3`, `Q4`, `Q9`, `Q12` | **Repo:** `offerRepository.js`, `appointmentRepository.js`, `slotRepository.js`, `waitingListRepository.js`, `outboxRepository.js`<br>**Service:** `offerResponseService.js`, `offerSweeper.js`<br>**API:** `offers.routes.js` | `TASK-04` | **P0 (Must Have)** | **High** |
| **TASK-06** | **Notification Subsystem & Outbox Background Worker (`GET /api/my-notifications`)** | Xây dựng `BackgroundWorker` tiêu thụ `outbox_events` (`SKIP LOCKED`), adapter `INotificationProvider` (in-app + mock SMS/Email), retry 3 lần trong 2 phút, cập nhật `sent_at`/`expires_at` (`dispatching → pending`) hoặc `delivery_failed` + cảnh báo nhân viên (`Q8`, `Q11`). | `US-02`, `US-09`, `Q8`, `Q11` | **DB:** `notifications`<br>**Repo:** `notificationRepository.js`, `outboxRepository.js`<br>**Worker:** `outboxWorker.js`, `notificationProvider.js`<br>**API:** `notifications.routes.js` | `TASK-03`, `TASK-04` | **P0 (Must Have)** | **High** |
| **TASK-07** | **UI Tối thiểu & Nhắc việc BR#4 cho Xác nhận lịch (`US-10`)** | Tích hợp giao diện Vanilla JS cho bệnh nhân đăng ký chờ / xem & phản hồi offer, nhân viên quản lý hàng chờ, và hộp thoại xác nhận nhắc việc báo bác sĩ sau `POST /api/appointments/:id/confirm` (Workaround `BR#4`). | `US-01`, `US-02`, `US-03`, `US-06`, `US-10` | **UI:** `public/js/api.js`, `public/js/views/patient.js`, `public/js/views/staff.js`, `public/styles.css` | `TASK-01`, `TASK-02`, `TASK-05`, `TASK-06` | **P1 (Should/UI)** | **Medium** |
| **TASK-08** | **Tự quản lý danh sách chờ của Bệnh nhân (`GET /api/my-waiting-list`, `DELETE /api/my-waiting-list/:id`)** | Cho phép bệnh nhân xem danh sách chờ cá nhân (ẩn `priority`, `Q10`) và tự hủy yêu cầu chờ (tự động nhả offer nếu đang `pending`). | `US-04`, `US-05` (`BR#9`, `Q10`) | **Repo:** `waitingListRepository.js`<br>**Service:** `waitingListService.js`<br>**API:** `waitingList.routes.js` | `TASK-01` | **P1 (Should Have)** | **Low** |

---

## 2. Sơ đồ Phụ thuộc (Task Dependency Graph)

```mermaid
flowchart LR
    T1["TASK-01: Patient Waiting List Registration (US-01)"]
    T2["TASK-02: Staff Waiting List & Priority (US-07, US-08)"]
    T3["TASK-03: Slot Reserved & Cancel Outbox (Q7, BR#8)"]
    T4["TASK-04: Matching Engine & Sequential Offer (US-06)"]
    T5["TASK-05: Offer Accept/Decline & Sweeper (US-03)"]
    T6["TASK-06: Notification & Outbox Worker (US-02, US-09)"]
    T7["TASK-07: Minimal UI & BR#4 Confirm Prompt (US-10)"]
    T8["TASK-08: Patient View/Cancel Waiting List (US-04, US-05)"]

    T1 --> T2
    T1 --> T4
    T1 --> T8
    T3 --> T4
    T3 --> T6
    T4 --> T5
    T4 --> T6
    T2 --> T7
    T5 --> T7
    T6 --> T7
```

**Thứ tự triển khai khuyến nghị:**
1. **Đợt 1 (Song song):** `TASK-01` (nền tảng dữ liệu & API đăng ký chờ) và `TASK-03` (mở rộng `slots` + `outbox_events`).
2. **Đợt 2:** `TASK-02` (staff waiting list + priority) và `TASK-04` (matching & offer creation).
3. **Đợt 3:** `TASK-05` (phản hồi offer + timeout sweeper) và `TASK-06` (notification + outbox worker).
4. **Đợt 4:** `TASK-07` (UI + BR#4 checklist) và `TASK-08` (US-04/US-05).

---

## 3. Coding Task được lựa chọn cho Workshop Activity 1

### Task lựa chọn: **TASK-01 — Đăng ký danh sách chờ cho Bệnh nhân (`POST /api/waiting-list`, `US-01`)**

- **Task ID:** `TASK-01`
- **Task name:** Hiện thực đăng ký danh sách chờ cho Bệnh nhân (`POST /api/waiting-list`)
- **Task objective:** Xây dựng hoàn chỉnh luồng backend (DB migration, repository SQL tham số hóa, service kiểm soát nghiệp vụ & bảo mật, REST route) cho phép bệnh nhân đăng ký vào danh sách chờ đáp ứng đầy đủ 4 kịch bản `AC-01.1` → `AC-01.4`, đồng thời bảo toàn tuyệt đối 16 API và 14 test hiện có của MedBook.
- **Related User Story:** `US-01` — *"Là Bệnh nhân, tôi muốn đăng ký vào danh sách chờ cho bác sĩ hoặc chuyên khoa mong muốn khi chưa có slot trống, để có cơ hội được khám sớm khi phát sinh lịch hủy."*

### Lý do lựa chọn `TASK-01` cho phạm vi Workshop (35 phút)
1. **Độc lập hoàn toàn (Zero upstream dependency):** Không bị chặn bởi Outbox Worker, Timeout Sweeper hay cổng SMS/Email; có thể thiết kế, lập trình, kiểm thử đơn vị và kiểm thử API (Activity 2) hoàn chỉnh ngay lập tức.
2. **Bộ Acceptance Criteria đầy đủ và định lượng nhất:** Có đủ 4 nhóm tình huống rõ ràng (`AC-01.1` Happy Path `201`, `AC-01.2` Alternative redirect slot trống `200`, `AC-01.3` Exception `400/409`, `AC-01.4` Conflict `BR#2` trùng giờ `409` & `Q9` gắn `replaceAppointmentId`).
3. **Thể hiện rõ giá trị của Human–AI Collaboration & Kiểm soát ràng buộc hệ thống:**
   - Buộc tuân thủ nghiêm 8 nguyên tắc trong `10-nguyen-tac-va-rang-buoc.md` (không thêm dependency, SQL thuần tham số hóa, phân lớp `route → service → repository`, partial unique index ở DB).
   - Phải chủ động lấp lỗ hổng đã biết của codebase hiện tại (`HT-GAP-03` thiếu kiểm tra trùng giờ `BR#2`, `HT-GAP-06` không lộ lỗi SQL, `HT-GAP-07` không spread `req.body`, `HT-GAP-11` không dùng `parseInt` lỏng).
   - Kiểm chứng rõ nguyên tắc bảo mật & quyền riêng tư (`BR#9` kiểm tra quyền sở hữu `replaceAppointmentId` tại tầng service; `Q10` dùng `PatientView` DTO ẩn hoàn toàn trường `priority`).
4. **Phù hợp thời lượng 35 phút:** Độ phức tạp `Medium`, phạm vi đủ sâu để viết Unit Tests theo hành vi (`node:test`) và thực hiện Code Review có chiều sâu ở Bước 4, nhưng không quá dàn trải như `TASK-05` hay `TASK-06`.

---

## 4. Human Review Checklist (Bước 0)

- [x] Feature đã được phân rã thành 8 coding tasks có phạm vi rõ ràng và triển khai độc lập theo từng đợt.
- [x] Các dependency giữa các task đã chính xác và không có vòng phụ thuộc.
- [x] `TASK-01` phù hợp thời lượng workshop và bám sát `US-01` + `AC-01.1`–`AC-01.4`.
- [x] Không có task nào vượt ngoài phạm vi MVP/Should Have đã duyệt trong `PrioritizedBacklog.md` (loại trừ `US-11`, `US-13`, `US-14`).
- [x] Đã thống nhất chọn **`TASK-01`** để chuyển sang **Bước 1: Xây dựng Development Context**.
