# Design — Clinic Queue (Phòng khám An Bình)

Tài liệu này mô tả **design system** và **thiết kế màn hình / UX** của app chờ phòng khám.
Dùng khi thêm hoặc sửa giao diện, để mọi màn hình nhất quán và vẫn dễ dùng với người già.

- Nguồn sự thật cho style: `src/app/globals.css`. Chữ hiển thị: `src/lib/i18n.tsx`.
- Khi code và tài liệu này lệch nhau, **code đúng**. Hãy cập nhật lại tài liệu.

---

## 1. Nguyên tắc thiết kế

1. **Người dùng chính là bệnh nhân, có cả người già và người không rành công nghệ.** Chữ to, nút to, mỗi màn hình chỉ một việc chính, câu ngắn và nói rõ phải làm gì.
2. **Một con số quan trọng nhất trên mỗi màn hình.** Với bệnh nhân là *số của bạn* và *số người phía trước*. Với lễ tân là *số đang gọi* và *bộ đếm*.
3. **Trạng thái phải đọc được bằng chữ, không chỉ bằng màu.** Màu chỉ để hỗ trợ. Mỗi trạng thái luôn có nhãn chữ, có icon nếu được.
4. **Không làm bệnh nhân hiểu nhầm là đã đến lượt.** Chỉ dùng câu "mời vào / đến quầy" khi số đã thật sự được gọi (`CALLED`).
5. **Không có hành động không hoàn tác được mà chỉ cần một cú bấm.** Bỏ qua lượt phải được xác nhận, và chỉ mở sau 5 phút (BR-03, BR-04).
6. **Song ngữ Việt / Anh**, tiếng Việt là mặc định. Mọi chuỗi mới phải có ở cả `vi` và `en`.
7. **Riêng tư:** giao diện chỉ hiện số thứ tự và trạng thái, không bao giờ hiện tên hay thông tin y tế.

---

## 2. Design system

### 2.1 Phong cách

Nền gradient navy → đen, có đường kẻ dọc mờ (`.lines`). Điểm nhấn là **thẻ số hologram** (`.card`) và tiêu đề chữ rất to. Có hai giao diện: **tối** (mặc định) và **sáng**.

- **Không dùng màu tím.** Màu nhấn chính là **đen** (biến `--accent`).
- **Góc vuông, bo nhỏ:** mọi nút, ô nhập, thẻ, khung, badge đều dùng `border-radius: var(--radius)` = **4px**. Không dùng kiểu bo tròn dạng viên thuốc (99px). Ngoại lệ duy nhất là các chấm tròn trang trí/chỉ báo (`.open i`, `.copy h1 .dot`) giữ `50%`.

### 2.2 Màu (CSS variables)

Mọi màu đều là biến CSS. **Không hardcode mã hex trong component.** `:root` là giao diện tối, `[data-theme="light"]` ghi đè cho giao diện sáng.

| Biến | Vai trò | Tối | Sáng |
|---|---|---|---|
| `--ink` | Chữ chính | `#f3f6ff` | `#0b1a33` |
| `--strong` | Chữ / gạch nhấn mạnh nhất | `#fff` | `#0b1a33` |
| `--soft` | Chữ đoạn văn phụ | `#dfe6f7` | `#24324f` |
| `--mute` | Chữ chú thích, trạng thái đã kết thúc | `#a9b6d3` | `#4a5878` |
| `--line` | Viền, đường kẻ | `#ffffff24` | `#0b1a331f` |
| `--glass` | Nền ô kính | `#ffffff0f` | `#ffffffb3` |
| `--panel` | Nền khung lớn (màn lễ tân) | `#00000033` | `#ffffff99` |
| `--accent` | Nhấn chính: dòng 2 của tiêu đề, cuối gradient logo, vạch rail | `#c7cdd8` (bạc) | `#000000` (đen) |
| `--pink` | Nhấn phụ (chấm tiêu đề, cấp cứu) | `#ff1fa8` | `#d1007f` |

> Vì sao giao diện tối không dùng đen thuần cho `--accent`: chữ đen trên nền navy/đen không đọc được. Ở giao diện tối, "đen" nằm ở nền (gradient kết thúc ở `#000`) và thẻ hologram; chữ nhấn dùng bạc trung tính để vẫn đạt tương phản.

**Màu trạng thái** (giao diện sáng dùng tông đậm hơn để đạt tương phản AA):

| Biến | Ý nghĩa | Tối | Sáng |
|---|---|---|---|
| `--cyan` | Đang chờ, còn thời gian; cũng là màu viền focus | `#38c8ff` | `#0077b6` |
| `--soon` | Sắp tới lượt; đang chờ phản hồi; tạm dừng | `#ffc24d` | `#9a5b00` |
| `--now` | Cần hành động ngay; lỗi; bị bỏ qua (phía lễ tân) | `#ff6a5c` | `#c4291c` |
| `--ok` | Đang khám, thành công, đang mở cửa | `#3fe0a0` | `#087f5b` |
| `--mute` | Đã xong / đã hủy / hết hạn | | |

Biến hình khối: `--radius` (4px).

Các biến cho thành phần: `--pill-bg`, `--pill-fg`, `--pill-glow`, `--ghost-border`, `--input-bg`, `--input-border`, `--placeholder`, `--confirm-bg`, `--alert-bg`, `--alert-fg`, `--ring-1..3`, `--grid-line`, `--rule-dash`.

> **Ngoại lệ:** thẻ hologram `.card` **luôn tối** ở cả hai giao diện. Nó tự khai báo lại các biến tối (`--cyan`, `--ok`, `--soon`, `--now`, `--mute`, `--line`) để màu trạng thái bên trong thẻ vẫn sáng rõ.

### 2.3 Chữ

- Font: **Mona Sans** (`next/font/google`, biến `--font-sans`), là variable font (weight 200–900), có subset tiếng Việt và italic.
- Cỡ chữ cơ sở: **18px**, line-height 1.55. Nút và ô nhập cũng 18px.
- Số dùng `font-variant-numeric: tabular-nums` để không bị nhảy khi đếm.
- Số thứ tự luôn hiện 3 chữ số: `p3(1)` → `001`.

| Vai trò | Class | Cỡ |
|---|---|---|
| Số trên thẻ | `.num` | `clamp(88px, 15vw, 150px)`, weight 900, gradient |
| Tiêu đề bệnh nhân | `.copy h1` | `clamp(46px, 8vw, 104px)`, weight 900, 2 dòng (`.w` + `.a`) |
| Số đang gọi (lễ tân) | `.cur .no` | `clamp(52px, 9vw, 80px)` |
| Bộ đếm | `.timer` | `clamp(36px, 6vw, 52px)` |
| Tiêu đề mục | `h2` | `clamp(22px, 3vw, 28px)` |
| Đoạn dẫn | `.lead p` | `clamp(18px, 2vw, 21px)` |
| Chú thích | `.note`, `.est` | 14–15px (xem mục 5) |

### 2.4 Thành phần

| Thành phần | Class | Ghi chú |
|---|---|---|
| Nút chính | `.pill` | Góc bo 4px (gần vuông), cao tối thiểu **54px**, nền `--pill-bg`. Hover nhấc 1px kèm glow |
| Nút phụ | `.pill.ghost` | Nền trong suốt, viền `--ghost-border` |
| Nút nhỏ (trong bảng) | `.pill.small` | Cao 44px, chữ 16px |
| Nút lớn nhất (lễ tân) | `.ctl .pill.main` | Cao 62px, chữ 20px. Chỉ dùng cho "Gọi số tiếp theo" |
| Nút bị khoá | `.pill:disabled` | `opacity: .4`, con trỏ `not-allowed` |
| Ô nhập số | `form.find input` | Cao 58px, chữ **28px** đậm, căn giữa, `inputMode="numeric"` |
| Thẻ hologram | `.card` | Nền đen, gradient số cyan → trắng → hồng (không tím). Tỉ lệ 3:4, nhãn trên, số hoặc QR ở giữa, `.badge` trạng thái ở dưới |
| Huy hiệu trạng thái | `.badge` | Màu lấy từ biến `--sc`, có icon (`StatusIcon`) |
| Nhãn trạng thái (bảng) | `.tag` | Viền và chữ cùng màu trạng thái |
| Ô kính số liệu | `.glass` | Dùng ở "Phòng khám lúc này" |
| Cảnh báo | `.alert` | Nền `--alert-bg`, viền `--now`, `role="alert"` |
| Hộp xác nhận | `.confirm` | Câu hỏi + nút đồng ý + nút "Không" |
| Thông báo kết quả | `.msg` / `.msg.okmsg` | `role="status"`. Vàng = lỗi, xanh = thành công |
| Lỗi form | `.err` | Màu `--now`, `role="alert"`, luôn giữ chỗ 1 dòng để layout không nhảy |
| Nút giao diện | `.theme` | Công tắc góc vuông 4px, `role="switch"`, có `aria-checked` |
| Chọn ngôn ngữ | `.lang` | Hai nút VI / EN với `aria-pressed` |

### 2.5 Bố cục và responsive

- Khung nội dung `.wrap`: tối đa 1180px, padding ngang `max(5vw, 18px)`.
- Trang bệnh nhân `.stage` là lưới 3 cột: **rail** (110px) | **thẻ** (≤360px) | **nội dung**.
  - ≤900px: ẩn rail, còn 2 cột.
  - ≤640px: 1 cột, thẻ tối đa 280px và căn giữa.
- Lễ tân `.cols`: danh sách (1.6fr) | lịch sử (1fr). ≤860px thì xếp 1 cột.
- ≤600px: bảng lượt chuyển thành dạng thẻ, nhãn cột lấy từ `data-l`.

### 2.6 Chuyển động

- Thẻ có ánh sáng xoay (`spin` 14s) và số có hiệu ứng ánh kim (`sheen` 6s).
- `prefers-reduced-motion: reduce` tắt toàn bộ animation và transition. Mọi animation mới phải tuân theo điều này.

### 2.7 Theme

- `src/lib/theme.tsx` chèn boot script để đặt `data-theme` **trước khi trang hiện ra**, tránh bị nháy. Thứ tự ưu tiên: lựa chọn đã lưu (`localStorage` key `pk-theme`), sau đó là cài đặt của hệ điều hành.
- Màu mới phải có giá trị cho cả hai giao diện và đạt tương phản **WCAG AA** trên nền tương ứng.

---

## 3. Màn hình và UX

### 3.1 Khung chung (`Header`)

- Logo **AN BÌNH** kèm dòng "Phòng khám cộng đồng". Bấm logo để về `/`.
- Bên phải là nút đổi giao diện sáng/tối và nút chọn VI / EN.
- Dòng trạng thái: chấm xanh "Đang mở cửa" hoặc chấm đỏ "Đang đóng cửa". Khi có sự kiện thì thêm "Hàng đợi đang tạm dừng" (màu `--soon`) hoặc lỗi mất kết nối (màu `--now`).

### 3.2 Bệnh nhân – nhập số (`/`)

**Mục tiêu:** bệnh nhân không quét được QR vẫn tự tra được lượt của mình.

- Bên trái là **rail** (số đang gọi / số đã cấp, xem mục 5). Ở giữa là thẻ "QUÉT MÃ QR". Bên phải là tiêu đề "Xem lượt **của bạn**".
- Có một đoạn hướng dẫn, ô nhập số (placeholder `001`) và nút "Xem lượt".
- Bên dưới có hai khối:
  - **"Phòng khám lúc này"**: số đang gọi, số người đang chờ, thời gian chờ nếu lấy số mới.
  - **Thông tin**: giờ làm việc, giờ vắng khách, cấp cứu (viền hồng).
- Các lỗi:

  | Tình huống | Câu hiển thị |
  |---|---|
  | Ô trống hoặc số không hợp lệ | "Hãy nhập số trên phiếu." |
  | Không tìm thấy số | "Không tìm thấy phiếu này. Hãy kiểm tra lại số trên phiếu." |
  | Lỗi máy chủ | "Máy chủ đang gặp lỗi…" |
  | Lỗi mạng | "Không kết nối được máy chủ…" |

- Tìm thấy số thì chuyển sang `/so/<số>?ngay=<YYYY-MM-DD>`.

### 3.3 Bệnh nhân – phiếu số (`/so/[number]`)

**Mục tiêu:** trả lời ngay hai câu hỏi "còn bao nhiêu người trước tôi?" và "tôi cần làm gì bây giờ?".

- Thẻ hologram ghi "SỐ CỦA BẠN", hiện số to kèm badge trạng thái. Khi lượt đã kết thúc, số chuyển xám (`.num.dim`).
- Tiêu đề 2 dòng và đoạn dẫn thay đổi theo trạng thái:

| View | Điều kiện | Màu | Tiêu đề | Bệnh nhân cần làm |
|---|---|---|---|---|
| `WAIT` | N ≥ 3 | `--cyan` | "N người / ~T phút" | Có thể đi đâu đó, quay lại trước giờ dự kiến |
| `SOON` | N = 1–2 | `--soon` | "Sắp tới lượt bạn" | Quay lại phòng khám ngay |
| `TURN` | N = 0, chưa được gọi | `--now` | "Đến lượt bạn rồi!" | Ở gần quầy, lễ tân sắp gọi |
| `CALLED` | Đã được gọi | `--now` | "Mời vào khám ngay" | Đến quầy trong thời gian đếm ngược mm:ss |
| `SERVING` | Đang khám | `--ok` | "Bạn đang được khám" | — |
| `DONE` | Khám xong | `--mute` | "Đã khám xong" | — |
| `SKIPPED` | Bị bỏ qua | `--mute` | "Lượt đã bị bỏ qua" | Báo lễ tân để lấy số mới ở cuối hàng |
| `CANCELLED` | Đã hủy | `--mute` | "Lượt đã bị hủy" | Liên hệ lễ tân |
| `EXPIRED` | Phiếu của ngày đã qua | `--mute` | "Phiếu đã hết hạn" | Lấy số mới |

- Thời gian chờ là **T = N × 5 phút** (BR-02). Giờ dự kiến bằng giờ máy chủ cộng T. Với `WAIT`/`SOON` luôn có dòng chú thích rằng đây chỉ là ước tính.
- Bộ đếm `CALLED` tính từ `deadlineAt` theo giờ máy chủ (`useServerNow`), nên tải lại trang không làm đếm lại từ đầu.
- Khi hàng đợi tạm dừng, các view `WAIT`/`SOON`/`TURN` hiện thêm `.paused-note`.
- Có nút **"Nghe đọc"** (Web Speech, tốc độ 0.9, đúng ngôn ngữ đang chọn) và nút **"Đổi số khác"**.
- Trang tự cập nhật qua SSE, kèm polling 30 giây làm dự phòng. Không cần bấm tải lại.
- Link không có ngày (`/so/48`) sẽ được tự ghim ngày vào địa chỉ, vì số thứ tự bắt đầu lại mỗi ngày.

### 3.4 Lễ tân (`/le-tan`)

**Mục tiêu:** gọi đúng thứ tự, không bỏ qua nhầm, và luôn biết hàng đợi đang ở đâu.

**Khối "đang gọi" (`.cur`)** có 3 trạng thái:

| Trạng thái | Hiển thị | Nút |
|---|---|---|
| Chưa gọi ai | `---`, "Chưa gọi bệnh nhân nào", "Số tiếp theo: 0xx" | — |
| `CALLED` | Số + "Đang chờ phản hồi" (`--soon`) + bộ đếm 5:00 | "Bệnh nhân có mặt", "Bỏ qua" (khoá cho tới khi hết 5 phút) |
| `SERVING` | Số + "Đang được phục vụ" (`--ok`) | "Khám xong" |

- Khi hết 5 phút, bộ đếm chuyển đỏ và hiện `.alert`: *"Đã hết 5 phút… Hệ thống không tự bỏ qua."*
- Bấm "Bỏ qua" thì mở hộp **xác nhận**. Chỉ khi bấm "Xác nhận bỏ qua" lượt mới chuyển sang `SKIPPED`.

**Thanh điều khiển:**
- **"Gọi số tiếp theo"** là nút lớn nhất. Nút bị khoá khi hàng đợi tạm dừng, khi đang có người được gọi hoặc đang khám, hoặc khi không còn ai chờ.
- **"Cấp số mới"**.
- **"Tạm dừng / Tiếp tục hàng đợi"**.

**Hai cột bên dưới:**
- **Danh sách lượt hôm nay:**
  - Bảng gồm số (link tới trang phiếu, ghi "(đăng ký lại từ …)" nếu có), nhãn trạng thái, giờ cấp và thao tác.
  - Lượt `WAITING` có nút "Hủy lượt". Lượt `SKIPPED` có nút "Đăng ký lại (số mới)", hoặc dòng "Đã cấp số mới …".
- **Lịch sử thay đổi:** giờ kèm mô tả từng sự kiện (`TicketEvent`).

**Màu trạng thái phía lễ tân:** `WAITING` = cyan, `CALLED` = soon, `SERVING` = ok, `SKIPPED` = now, `DONE`/`CANCELLED` = mute.

**Lỗi thao tác:** API trả 409 kèm mã lỗi, giao diện hiện câu tương ứng trong `t.staff.errors`. Ví dụ `INVALID_STATE`: "Lượt này đã được xử lý bởi thao tác khác…"

---

## 4. Chữ hiển thị (i18n)

- Tất cả chuỗi nằm trong `src/lib/i18n.tsx`. `en` có kiểu `Dict = typeof vi`, nên thiếu key sẽ báo lỗi khi typecheck.
- Giọng văn: xưng "bạn", câu ngắn, **nói việc cần làm** ("Hãy quay lại phòng khám ngay"), tránh thuật ngữ kỹ thuật.
- Chuỗi có tham số viết dạng hàm, ví dụ `nextNo: (n) => …`. Tiếng Anh phải xử lý số ít / số nhiều.
- Thông báo lỗi phải nói **chuyện gì xảy ra** và **làm gì tiếp theo**.

---

## 5. Khả năng tiếp cận — checklist cho UI mới

- [ ] Vùng bấm cao ít nhất **44px**. Nút chính cao 54px trở lên.
- [ ] Chữ nội dung ≥ 18px. Chữ chú thích không nhỏ hơn 16px (mục tiêu, hiện có chỗ 14–15px).
- [ ] Tương phản đạt WCAG AA ở **cả hai** giao diện.
- [ ] Trạng thái có nhãn chữ, không chỉ dựa vào màu.
- [ ] Có focus ring (`:focus-visible` là viền 3px `--cyan`). Không được tắt outline.
- [ ] Vùng thay đổi trực tiếp có `aria-live="polite"`. Lỗi dùng `role="alert"`, kết quả dùng `role="status"`.
- [ ] Phần trang trí có `aria-hidden="true"`.
- [ ] Lý do một nút bị khoá phải hiện bằng chữ, không chỉ nằm trong tooltip `title`.
- [ ] Có chuỗi `vi` và `en`, đã kiểm tra ở màn hình rộng 360px.
- [ ] Tuân theo `prefers-reduced-motion`.

---

## 6. Vấn đề UX đã biết (cần sửa)

| # | Màn hình | Vấn đề | Hướng sửa |
|---|---|---|---|
| 1 | Bệnh nhân (rail) | Khung "ĐANG GỌI" hiện `--- / 001`, tức số đang gọi / số đã cấp, nhưng chỉ có một nhãn. Người dùng dễ đọc nhầm là đang gọi 001. Bản tiếng Anh lại ghi "SERVING". | Ghi nhãn riêng cho từng số ("Đang gọi", "Đã cấp đến"), hoặc bỏ số đã cấp. Khi chưa gọi ai thì ghi "Chưa gọi". Tiếng Anh: "NOW CALLING". |
| 2 | Bệnh nhân – phiếu số | `TURN` ("Đến lượt bạn rồi!") dùng cùng màu `--now` với `CALLED`. Bệnh nhân dễ tưởng mình đã được gọi. | Đổi chữ thành "Bạn là người tiếp theo" và dùng màu khác `CALLED`. |
| 3 | Bệnh nhân – phiếu số | `CALLED` có tiêu đề "Mời vào khám ngay" nhưng đoạn dẫn lại bảo "đến quầy". | Thống nhất một chỉ dẫn: đến quầy lễ tân. |
| 4 | Lễ tân | "Hủy lượt" chạy ngay khi bấm, không có bước xác nhận. | Thêm hộp xác nhận giống phần bỏ qua. |
| 5 | Lễ tân | Hộp xác nhận bỏ qua không gắn với một số cụ thể và nút có `autoFocus`. Hộp có thể tự hiện cho số khác. | Lưu số đang xác nhận, chỉ hiện hộp khi số đó khớp với số đang gọi. |
| 6 | Bệnh nhân – nhập số | Số sai định dạng dùng chung câu lỗi với ô trống. Lỗi mạng nói "Đang thử lại…" nhưng form không thử lại. | Tách riêng các câu lỗi cho đúng tình huống. |
| 7 | Chung | Chữ chú thích 14–15px màu `--mute`, nút khoá `opacity .4`: khó đọc với người già. | Tăng lên 16px trở lên và kiểm tra tương phản. |
| 8 | Lễ tân | Lý do khoá nút "Bỏ qua" và "Gọi số tiếp theo" chỉ nằm trong tooltip. | Hiện lý do bằng chữ ngay cạnh nút. |
| 9 | Bệnh nhân – phiếu số | Phiếu đã được đăng ký lại không cho biết số mới. | Hiện số mới kèm link tới phiếu mới. |
| 10 | Chung | Giờ mở cửa và giờ dự kiến tính theo múi giờ của thiết bị, không theo `CLINIC_TZ`. | Định dạng giờ theo múi giờ phòng khám. |
