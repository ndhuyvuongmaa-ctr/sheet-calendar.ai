# Nhắc việc qua Email + Telegram

Hệ thống nhắc deadline chạy hoàn toàn trên hạ tầng Google. Không server, không đăng nhập,
không tốn phí. Mỗi việc tự đặt số ngày muốn được nhắc trước.

## Bảng dữ liệu

| Cột | Tên | Bạn nhập | Ý nghĩa |
|-----|-----|----------|---------|
| A | Nội dung | ✍️ | Việc cần làm |
| B | Hạn | ✍️ | Bấm đúp vào ô để hiện lịch chọn ngày giờ |
| C | Nhắc trước L1 (ngày) | ✍️ | Ví dụ `3` = nhắc trước hạn 3 ngày. Để trống nếu không cần |
| D | Nhắc trước L2 (ngày) | ✍️ | Ví dụ `1` = nhắc thêm lần nữa trước 1 ngày |
| E | Email | ☑️ | Tick để nhận qua email |
| F | Telegram | ☑️ | Tick để nhận qua Telegram |
| G | Xong | ☑️ | Tick khi làm xong — hệ thống ngừng nhắc |
| H–J | Đã nhắc… | 🤖 | Script tự điền, bạn không cần đụng vào |

Ba cột cuối vừa chống gửi trùng, vừa để bạn nhìn thấy hệ thống có thật sự chạy hay không.

**Giờ gửi:** nhắc được gửi lúc **8:00 sáng** của ngày cần nhắc, không phải đúng giờ hạn chót.
Đặt hạn 23:59 ngày 15 với "nhắc trước 3 ngày" thì bạn nhận tin sáng ngày 12, chứ không phải
lúc nửa đêm. Đổi giờ này ở `CAU_HINH.GIO_NHAC`.

## Cài đặt

### 1. Tạo bảng tính và dán mã

Tạo một Google Sheet mới → **Tiện ích mở rộng → Apps Script** → xoá hết mã mặc định →
dán toàn bộ nội dung [`Code.gs`](Code.gs) vào → **Lưu**.

### 2. Đặt múi giờ

Trong Apps Script: **Cài đặt dự án** (biểu tượng bánh răng) → **Múi giờ** →
chọn `(GMT+07:00) Bangkok, Hanoi, Jakarta`.

> Bỏ qua bước này thì giờ gửi nhắc sẽ lệch. Đây là lỗi hay gặp nhất.

### 3. Tạo bot Telegram

1. Mở Telegram, tìm **@BotFather**, gửi `/newbot`, đặt tên và username cho bot.
2. BotFather trả lại một chuỗi token dạng `1234567890:AAH...`.
3. Trong Apps Script: **Cài đặt dự án → Thuộc tính tập lệnh → Thêm thuộc tính tập lệnh**
   - Tên: `TELEGRAM_TOKEN`
   - Giá trị: dán token vừa nhận
4. **Lưu thuộc tính tập lệnh**.

> Token này là chìa khoá điều khiển bot của bạn — chỉ nhập trực tiếp vào ô Thuộc tính tập lệnh,
> đừng viết thẳng vào mã và đừng gửi cho ai.

Nếu không muốn dùng Telegram, bỏ qua bước này và chỉ tick cột Email.

### 4. Khởi tạo và bật chạy tự động

Quay lại bảng tính, **tải lại trang**. Menu **⏰ Nhắc việc** sẽ xuất hiện:

1. **🧱 Khởi tạo bảng** — tạo tab `VIỆC` với đầy đủ cột, ô tick, lịch chọn ngày và tô màu
   (đỏ = quá hạn, vàng = sắp tới hạn, xám = đã xong).
2. Mở Telegram, bấm **START** với bot của bạn rồi gửi cho nó một tin bất kỳ.
3. **🔗 Lấy Telegram chat ID** — tự động đọc và lưu chat ID, không cần gõ tay.
4. **🧪 Gửi thử** — kiểm tra cả hai kênh.
5. **⚙️ Cài đặt tự động chạy** — bật kiểm tra mỗi giờ.

Lần chạy đầu tiên Google sẽ hỏi cấp quyền. Chọn tài khoản → *Nâng cao* →
*Chuyển đến … (không an toàn)* → **Cho phép**. Cảnh báo này xuất hiện vì script do bạn tự viết
chứ chưa qua kiểm duyệt của Google, không phải vì nó nguy hiểm.

Xong. Kiểm tra lại bất cứ lúc nào bằng **❤️ Kiểm tra tình trạng**.

## Cách hoạt động

Mỗi giờ, script quét bảng và với mỗi dòng chưa tick "Xong":

- Tính mốc nhắc lần 1 = `ngày hạn − C ngày`, vào lúc 8:00 sáng. Tương tự lần 2 với cột D.
- Nếu đã qua mốc mà cột "Đã nhắc" còn trống → gửi, rồi ghi dấu thời gian vào đó.
- Nếu quá hạn mà chưa xong → gửi thêm một lần cảnh báo (tắt bằng `NHAC_KHI_QUA_HAN: false`).

Chống gửi trùng dựa vào chính ô "Đã nhắc" nên chỉ tốn một phép đọc, không quét lịch sử.
Có thêm khoá `LockService` để hai lượt chạy chồng nhau không gửi đôi.

## Tuỳ chỉnh

Sửa khối `CAU_HINH` ở đầu file:

```javascript
const CAU_HINH = {
  TEN_SHEET: 'VIỆC',
  GIO_NHAC: 8,                 // đổi sang 7 nếu muốn nhận sớm hơn
  MUI_GIO: 'Asia/Ho_Chi_Minh',
  NHAC_KHI_QUA_HAN: true,      // false = không nhắc khi đã trễ
  TEN_NGUOI_GUI: 'Nhắc việc',
};
```

Muốn thêm lần nhắc thứ 3: thêm cột vào `COT` và `TIEU_DE`, rồi thêm một mục vào mảng `cacLan`
trong hàm `_quetVaGui`.

Muốn gửi email tới địa chỉ khác: thêm thuộc tính tập lệnh `EMAIL_NHAN`.

## Giới hạn cần biết

Với tài khoản Gmail thường:

- **90 phút** tổng thời gian chạy trigger mỗi ngày. Script này chạy vài giây mỗi giờ nên
  dùng chưa tới 5 phút/ngày.
- **~100 người nhận email mỗi ngày.** Telegram không có giới hạn này.
- **20.000** lệnh gọi mạng mỗi ngày — thừa sức cho Telegram.

## Xử lý sự cố

| Hiện tượng | Nguyên nhân thường gặp |
|---|---|
| Không nhận được gì | Chưa bật **Cài đặt tự động chạy**, hoặc chưa tick cột Email/Telegram |
| Nhắc sai giờ | Chưa đặt múi giờ ở bước 2 |
| Telegram báo `chat not found` | Chưa bấm START với bot, hoặc chạy **Lấy Telegram chat ID** trước khi nhắn cho bot |
| Ô "Đã nhắc" hiện ⚠️ | Có lỗi khi gửi, nội dung lỗi ghi ngay trong ô đó |
| Nhắc lại việc đã gửi | Ai đó xoá nội dung ô "Đã nhắc" — chỉ cần để yên là không lặp |
