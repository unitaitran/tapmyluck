# tapmyluck: web thiệp lì xì Tết Đinh Mùi 2027

Trả lời người dùng (Tài) bằng tiếng Việt, ngắn gọn, ít thuật ngữ. Tài khó tính về giao diện và không thích ngồi test hay đọc log: hãy tự chạy, tự kiểm tra trên khổ điện thoại, rồi chỉ báo kết quả.

## Sản phẩm là gì

Học sinh, sinh viên hay gửi QR cho nhau để xin lì xì và đăng story. Web này thay cái QR trần bằng một link có bất ngờ: bấm vào thấy nhân vật cầm bao lì xì, bóc ra có lời chúc và QR của người gửi.

Mục tiêu là lan truyền: người nhận xem xong bấm "Làm lì xì của tôi".

## Flow đã chốt (không tự thêm bước)

Người gửi:
1. Mở đầu
2. Chọn mẫu thiệp
3. Tải ảnh QR lên (mẫu chỉ có lời chúc thì bỏ qua bước này)
4. Trang trí: chọn nhân vật cầm QR, dán sticker, đổi nền, chỉnh khung QR
5. Viết lời chúc
6. Sao chép link hoặc lưu ảnh (để đăng story)

Người nhận:
1. Thấy link trong Mess hoặc trên story
2. Vào web, bấm "Bóc bao"
3. Thấy lời chúc và QR ngân hàng
4. Bấm "Làm lì xì của tôi" để về bước chọn mẫu

## Quy tắc bắt buộc

- Không dính tới tiền: không hỏi số tài khoản, không mở app ngân hàng, không xác nhận chuyển khoản.
- QR ngân hàng CHỈ hiện bên trong web. Ảnh story và ảnh xem trước của link chỉ có mã mở web.
- Không đăng nhập, không bắt cài app. Khách có cả học sinh cấp 2, giữ càng ít dữ liệu càng tốt.
- QR luôn quét được: nền trắng, viền trắng đủ rộng, nằm trên mọi sticker, tay hoặc miệng nhân vật không che vào phần mã.
- Mã mở web màu đỏ đậm, QR ngân hàng màu đen, để hai mã không bị lẫn.
- Làm cho cả điện thoại (390px) và desktop, cả hai đều phải đẹp. Nút chạm tối thiểu 44px. Phải chạy được trong trình duyệt của Messenger, Zalo, Instagram, TikTok.

## Tài liệu trong dự án

- `docs/thiet-ke.md`: màu, font, danh sách hình, cách ghép nhân vật với QR. Đọc trước khi làm giao diện.
- `docs/ke-hoach.md`: đề xuất kỹ thuật, thứ tự việc, các câu cần hỏi Tài.
- `mockup/*.html`: mockup bấm được, mở thẳng bằng trình duyệt. Bắt đầu từ `mockup/Main.html`.
- `mockup/anh/*.png`: ảnh chụp từng màn.
- `public/img/`: hình dùng thật.

Mockup là chuẩn về giao diện và chữ. Code trong mockup chỉ để tham khảo toạ độ và cách kéo thả, hãy viết lại cho sạch, đừng chép khung chạy của nó.

## Mốc thời gian

- Mùng 1 Tết: thứ Bảy 6/2/2027. Giao thừa là đêm 29 Tết, 5/2 (năm nay không có 30 Tết).
- Dự kiến: chốt hình trước 3/1, code 4/1 đến 17/1, ra mắt 18/1.
