# Clinic Queue — App chờ phòng khám

Bệnh nhân quét mã QR trên phiếu để xem **còn bao nhiêu người trước mình** và **thời gian chờ ước tính**. Lễ tân gọi số, theo dõi bộ đếm 5 phút và xác nhận bỏ qua trên một màn hình riêng.

MVP theo business rule BR-01..BR-05: một hàng đợi, một bác sĩ, gọi theo thứ tự số, không ưu tiên, **T = N × 5 phút**.

## Stack

Next.js 16 (App Router) · React 19 · TypeScript · PostgreSQL · Prisma 7 · Zod 4 · Server-Sent Events · Vitest · oxlint · Prettier

## Chạy lần đầu (Windows)

Cần cài: **Node.js 26**, **pnpm** (`npm install -g pnpm@12`), **Docker Desktop**.

```powershell
cd $HOME\Documents\clinic-queue
copy .env.example .env
pnpm install
pnpm db:up                       # chạy PostgreSQL bằng Docker
pnpm db:migrate --name init      # tạo bảng
pnpm prisma db seed              # (tuỳ chọn) dữ liệu mẫu: 043 đang khám, 044–048 đang chờ
pnpm dev
```

Mở:

| Trang | Địa chỉ |
|---|---|
| Bệnh nhân — nhập số | http://localhost:3000 |
| Bệnh nhân — mở từ QR | http://localhost:3000/so/48 |
| Màn hình lễ tân | http://localhost:3000/le-tan |

Mở trang bệnh nhân và màn hình lễ tân cạnh nhau: bấm "Gọi số tiếp theo" thì trang bệnh nhân tự cập nhật.

## Lệnh

| Lệnh | Việc |
|---|---|
| `pnpm test` | Unit test quy tắc nghiệp vụ (`src/domain/queue.test.ts`) |
| `pnpm typecheck` | Kiểm tra kiểu |
| `pnpm lint` | oxlint |
| `pnpm build` / `pnpm start` | Build và chạy bản production |

## Cấu trúc

```
prisma/schema.prisma        Ticket, TicketEvent (lịch sử), QueueDay (tạm dừng)
src/domain/queue.ts         Quy tắc thuần: T = N × 5, đếm N, chọn số tiếp theo, chuyển trạng thái, điều kiện bỏ qua
src/server/queue-service.ts Thao tác với DB, mỗi thao tác ghi chạy trong transaction có khoá theo ngày
src/app/api/...             API: /api/queue, /api/tickets/[number], /api/staff/queue, /api/staff/actions, /api/events (SSE)
src/app/so/[number]         Trang bệnh nhân mở từ QR
src/app/le-tan              Màn hình lễ tân
src/lib/i18n.tsx            Tiếng Việt / English cho cả hai màn hình
```

## Cách đáp ứng business rule

- **BR-02:** `estimateWaitMinutes(N) = N × 5`. N là số lượt Đang chờ, Đang chờ phản hồi hoặc Đang được phục vụ có số nhỏ hơn. Lượt bị bỏ qua hoặc đã hủy không được tính.
- **BR-04:** khi gọi số, máy chủ lưu `calledAt` và `deadlineAt`. Bộ đếm trên màn hình tính từ `deadlineAt` theo giờ máy chủ, nên tải lại trang hay đổi máy cũng không bị đếm lại từ đầu.
- **BR-03 / US-16:** API từ chối bỏ qua trước khi hết hạn (`TOO_EARLY`). Hết 5 phút chỉ hiện cảnh báo, hệ thống không tự bỏ qua.
- **TC-09:** mọi thao tác ghi dùng `pg_advisory_xact_lock` theo ngày, và kiểm tra lại trạng thái trong transaction. Hai lễ tân bấm cùng lúc thì thao tác thứ hai nhận `INVALID_STATE`.
- **BR-05:** "Đăng ký lại" tạo số mới ở cuối hàng và liên kết với lượt cũ. Lượt cũ vẫn giữ trạng thái Bị bỏ qua, và link QR cũ vẫn hiện lượt cũ.
- **Quyền riêng tư:** chỉ lưu số thứ tự và trạng thái. Không lưu tên hay thông tin y tế.

## Giả định và việc còn mở

- **Số thứ tự bắt đầu lại mỗi ngày**, theo `CLINIC_TZ` (mặc định `Asia/Ho_Chi_Minh`). Cần phòng khám xác nhận.
- **Hết giờ làm việc mà vẫn còn người chờ:** chưa xử lý, các lượt vẫn ở trạng thái Đang chờ.
- **Chưa có đăng nhập cho lễ tân.** Phải bảo vệ `/le-tan` và `/api/staff/*` trước khi dùng thật.
- **SSE chạy trong một tiến trình Node.** Khi chạy nhiều máy chủ, cần thay bằng Postgres `LISTEN/NOTIFY` hoặc Redis.
- **In phiếu kèm QR** chưa có. Hiện số trong bảng lễ tân là link tới trang của phiếu.
