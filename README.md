# MedBook — Hướng Dẫn Dùng Web & Test Demo

Ứng dụng web demo **đặt lịch khám bệnh viện (MedBook)** thuộc khóa học *AI-Driven SDLC / Spec-Kit*.

> **Lưu ý:** Đây là bản demo phục vụ học tập và kiểm thử luồng nghiệp vụ, sử dụng đăng nhập mô phỏng (không dùng cho dữ liệu bệnh viện thật).

---

## 1. Truy cập nhanh để xem UI & test

### Cách 1: Mở trực tiếp trên trình duyệt (Nhanh nhất — không cần cài đặt)
- **Link Demo UI (GitHub Pages):** https://sannguyen2012.github.io/medbook-speckit-hocvien/
- Chạy bằng **Chế độ Demo (trình duyệt)** với dữ liệu mẫu lưu tạm trên `localStorage`.
- Muốn đưa dữ liệu về trạng thái ban đầu bất cứ lúc nào: mở link kèm `?reset=1` → https://sannguyen2012.github.io/medbook-speckit-hocvien/?reset=1

### Cách 2: Chạy bản Full-stack (Node.js + PostgreSQL thật) trên GitHub Codespaces
Phù hợp khi bạn muốn test API thật, kiểm tra ràng buộc database hoặc chạy bộ test tự động (`npm test`):
1. Bấm nút **Code** (màu xanh) ở đầu trang repo → chọn tab **Codespaces** → **Create codespace on main**.
2. Đợi môi trường tự khởi tạo (đã cài sẵn PostgreSQL 16, migrate và nạp dữ liệu mẫu).
3. Mở terminal trong Codespaces và chạy:
   ```bash
   cd medbook
   npm start
   ```
4. Codespaces sẽ tự bật đường dẫn xem web ở cổng `4300`.
5. Để chạy bộ kiểm thử tự động (lint + unit test + API integration test):
   ```bash
   cd medbook
   npm run lint
   npm test
   ```

### Cách 3: Chạy trên máy cá nhân (Local)
- **Có Docker Desktop:**
  ```bash
  cd medbook
  docker compose up --build
  ```
  Sau đó mở: `http://localhost:4300`
- **Không có Docker (chỉ xem UI & bấm thử bằng chế độ Demo):**
  ```bash
  cd medbook
  npm ci
  npx serve public
  ```
  Sau đó mở link hiển thị kèm `?demo=1` (ví dụ `http://localhost:3000/?demo=1`).

---

## 2. Tài khoản đăng nhập mẫu

Tại màn hình đăng nhập, bạn có thể **chọn nhanh** trong ô **Tài khoản có sẵn** hoặc nhập tay email.

- **Mật khẩu chung cho mọi tài khoản:** `demo123`

| Vai trò | Email | Quyền thao tác |
| --- | --- | --- |
| **Bệnh nhân** | `an@medbook.local` *(Nguyễn Minh An)* | Tìm bác sĩ, xem khung giờ trống, giữ chỗ, hủy lịch của mình |
| **Bệnh nhân** | `linh@medbook.local`, `huy@medbook.local`, `nhi@medbook.local`, `nam@medbook.local` | Tương tự (để test nhiều bệnh nhân đặt cùng khung giờ) |
| **Nhân viên** | `mai.staff@medbook.local` *(Điều phối viên Mai)* | Xem toàn bộ lịch hẹn trong ngày, xác nhận/hủy lịch, thêm/chặn/mở khung giờ |
| **Nhân viên** | `khanh.staff@medbook.local`, `lan.staff@medbook.local` | Tương tự |

---

## 3. Kịch bản test các luồng chính (3 phút)

### Luồng 1 — Bệnh nhân tìm bác sĩ & đặt lịch (Giữ chỗ)
1. Chọn tài khoản `an@medbook.local` → bấm **Đăng nhập**.
2. Ở mục **Tìm bác sĩ**, thử lọc theo **Chuyên khoa** (ví dụ *Tim mạch*) hoặc gõ tên bác sĩ rồi bấm **Tìm**.
3. Bấm **Xem giờ** ở một bác sĩ (ví dụ *BS. Phạm Mạnh Hùng*).
4. Chọn **Ngày khám** (mặc định là hôm nay) và **Hình thức khám** (*Khám trực tiếp* hoặc *Tư vấn online*).
5. Bấm **Giữ chỗ** tại một khung giờ trống.
6. **Kết quả mong đợi:**
   - Hiện thông báo *"Đã giữ chỗ, chờ nhân viên xác nhận"*.
   - Lịch hẹn mới xuất hiện ở mục **Lịch của tôi** với trạng thái **Chờ xác nhận**.
   - Số khung giờ trống của bác sĩ giảm đi 1.

### Luồng 2 — Nhân viên xác nhận lịch hẹn
1. Bấm **Đăng xuất** ở góc dưới thanh bên trái.
2. Chọn tài khoản `mai.staff@medbook.local` → bấm **Đăng nhập**.
3. Ở mục **Lịch hẹn**, kiểm tra ngày hôm nay sẽ thấy lịch bệnh nhân vừa đặt ở trạng thái **Chờ xác nhận**.
4. Bấm **Xác nhận**.
5. **Kết quả mong đợi:**
   - Hiện thông báo *"Đã xác nhận lịch hẹn"*.
   - Trạng thái lịch chuyển sang **Đã xác nhận**.

### Luồng 3 — Nhân viên quản lý khung giờ (Thêm / Chặn / Mở lại)
1. Vẫn ở tài khoản nhân viên (`mai.staff@medbook.local`), nhìn sang cột **Lịch làm việc**.
2. Ở form thêm mới: chọn bác sĩ, ngày, giờ bắt đầu – giờ kết thúc (ví dụ `11:00` – `11:30`) → bấm **Thêm khung giờ**.
3. Thử bấm **Chặn giờ** ở một khung giờ đang **Còn trống** → trạng thái đổi thành **Đã đặt** (bệnh nhân sẽ không đặt được giờ này nữa).
4. Bấm **Mở lại** để trả khung giờ về **Còn trống**.
   - *Case lỗi để test:* Thử bấm **Mở lại** trên một khung giờ đang có lịch hẹn hoạt động → hệ thống sẽ báo lỗi và yêu cầu hủy lịch hẹn trước.

### Luồng 4 — Bệnh nhân hủy lịch & kiểm tra giải phóng khung giờ
1. Đăng xuất, đăng nhập lại bằng `an@medbook.local`.
2. Ở mục **Lịch của tôi**, thấy lịch vừa được nhân viên xác nhận đã đổi sang **Đã xác nhận**.
3. Bấm **Hủy** trên một lịch hẹn.
4. **Kết quả mong đợi:**
   - Trạng thái lịch chuyển sang **Đã hủy**.
   - Khung giờ tương ứng tự động trống trở lại để người khác có thể đặt.

### Luồng 5 — Đăng ký danh sách chờ (Day 3 — `TASK-01`, `POST /api/waiting-list`)
Đăng nhập bằng tài khoản **Bệnh nhân** (ví dụ `huy@medbook.local`), cuộn xuống mục **Danh sách chờ khám** để test thủ công các nhánh nghiệp vụ:
1. **Đăng ký thành công (`201 Created`, `AC-01.1`):**
   - Chọn bác sĩ **BS. Hoàng Anh Tuấn** (hoặc chọn ngày đã kín lịch / không có slot trống, ví dụ 3 ngày tới) → bấm **Đăng ký danh sách chờ**.
   - **Kết quả:** Hiện khung xanh *Đã vào danh sách chờ (#...)* với trạng thái `waiting` (không lộ `priority`).
2. **Chặn trùng đăng ký (`409 Conflict`, `AC-01.3`):**
   - Bấm **Đăng ký danh sách chờ** thêm lần nữa với cùng bác sĩ và ngày đó.
   - **Kết quả:** Hiện khung đỏ báo *"Bạn đã đăng ký danh sách chờ cho mục tiêu và ngày khám này"*.
3. **Điều hướng đặt trực tiếp khi còn giờ trống (`200 OK`, `AC-01.2`, `BR#7`):**
   - Chọn bác sĩ/ngày đang còn khung giờ trống (ví dụ **BS. Nguyễn Thu Mai** vào **ngày mai**) → bấm **Đăng ký danh sách chờ**.
   - **Kết quả:** Hiện khung vàng *"Hiện vẫn còn khung giờ trống phù hợp, vui lòng đặt lịch trực tiếp"* kèm danh sách slot có nút **Giữ chỗ** ngay bên dưới.
4. **Kiểm tra dữ liệu lỗi (`400`, `BR#1`, `AC-01.3`):**
   - Chọn **Chuyên khoa** *Da liễu* nhưng chọn **Bác sĩ** *BS. Phạm Mạnh Hùng* (Tim mạch) → báo *"Bác sĩ không thuộc chuyên khoa đã chọn"*.
   - Chọn **Ngày khám mong muốn** trong quá khứ → báo *"Ngày khám không được nằm trong quá khứ"*.
5. **Trùng lịch hẹn & Đổi lịch sớm hơn (`409` / `201`, `BR#2`, `Q9`):**
   - Đăng nhập `an@medbook.local` (đang có lịch hôm nay), thử đăng ký chờ trong hôm nay mà bỏ trống ô **Đổi sớm hơn lịch hiện tại** → báo trùng lịch hẹn. Chọn lịch hiện tại trong ô thay thế và nhập khung giờ sớm hơn → được phép đăng ký.

### Các chi tiết khác có thể test thêm
- **Giao diện Sáng / Tối:** Bấm nút **Giao diện tối** ở cuối thanh bên trái (trạng thái được lưu lại khi tải lại trang).
- **Giữ phiên đăng nhập:** Nhấn `F5` (tải lại trang) khi đã đăng nhập — hệ thống tự khôi phục phiên thay vì bắt đăng nhập lại.
- **Chống đặt trùng khung giờ:** Đặt một khung giờ bằng `an@medbook.local`, sau đó đăng nhập `linh@medbook.local` kiểm tra khung giờ đó không còn trong danh sách trống.

---

## 4. Cấu trúc thư mục & tài liệu kỹ thuật

- `medbook/` — Mã nguồn ứng dụng (Express 4, PostgreSQL 16, Vanilla JS) và tài liệu chi tiết tại [medbook/README.md](./medbook/README.md).
- `.github/workflows/` — Pipeline CI tự động (`ci.yml`) và deploy giao diện demo (`pages.yml`).
- `.devcontainer/` — Cấu hình môi trường GitHub Codespaces.
