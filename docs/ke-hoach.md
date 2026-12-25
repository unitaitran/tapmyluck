# Kế hoạch code

Các quyết định đã chốt nằm ở mục "Đã chốt với Tài" bên dưới.

## Đề xuất kỹ thuật

- Vite + React + TypeScript, web tĩnh, thêm một API nhỏ để lưu thiệp.
- Đọc QR từ ảnh ngay trên máy khách (ví dụ `jsqr`), rồi vẽ lại mã mới cho nét (ví dụ `qrcode`). Không tải ảnh gốc lên server. Nếu ảnh không đọc được thì báo khách chụp lại.
- Ảnh story vẽ bằng canvas trên máy khách.

## Link chứa gì

Thiệp gồm: mẫu, nhân vật, nền, danh sách sticker (vị trí, cỡ, góc xoay), khung QR, chữ dưới mã, lời chúc, tên người gửi, nội dung QR.

Gói hết vào link thì không cần server, nhưng link dài và mã mở web trên story sẽ quá dày, khó quét. Vì vậy đề xuất:

1. Mã hoá thiệp trên máy khách, gửi bản đã mã hoá lên server, nhận về một id ngắn.
2. Link có dạng `/t/<id>#<khoá>`. Phần sau dấu `#` không được gửi lên server, nên server giữ thiệp mà không đọc được nội dung.
3. Đặt hạn tự xoá, ví dụ sau Rằm tháng Giêng.

Lưu ý: ai có link đầy đủ đều xem được QR, giống như khi gửi QR trực tiếp.

Ảnh xem trước trong Mess muốn ghi "Dê nhà Minh có lộc cho bạn" thì server phải biết tên Minh. Cần hỏi Tài: lưu riêng tên hiển thị ở dạng đọc được, hay dùng câu chung cho mọi thiệp.

## Tình trạng (25/12/2026)

Bước 1 đến 6 đã xong, chạy trên máy bằng `npm start` (cổng 5180). Bước 7 còn chờ tài khoản Cloudflare, tên miền và thử trên điện thoại thật. Cách đưa lên mạng: `docs/dua-len-mang.md`.

## Thứ tự làm

1. Dựng dự án, màu, font, bố cục điện thoại.
2. Màn trang trí (khó nhất): thiệp là một khung 390x520, kéo thả bằng cảm ứng.
3. Tải ảnh QR, đọc mã, vẽ lại. Thử quét bằng điện thoại thật.
4. Lưu thiệp, tạo link, màn người nhận.
5. Ảnh story và ảnh xem trước của link.
6. Màn mở đầu, chọn mẫu, viết lời chúc.
7. Thử trong trình duyệt của Mess, Zalo, Instagram, TikTok, cả iPhone và Android. Đưa lên mạng.

Mỗi bước xong thì cho Tài xem được trên điện thoại.

## Đã chốt với Tài (25/12/2026)

- Tên web: tapmyluck (trước là openmyluck, vài khoá lưu trên máy khách và tên kho dữ liệu thử vẫn giữ tên cũ). Chưa mua tên miền.
- Tiêu đề màn mở đầu: "Cốc Cốc, Lộc Lộc" (đổi ngày 25/12/2026).
- Làm cho cả desktop và điện thoại.

Theo đề xuất, Tài không phản đối:

- Giữ giao diện ảnh thật.
- 6 mẫu mở thẳng vào màn trang trí. Chữ và khung riêng của mẫu giữ nguyên, khách thêm sticker và chỉnh QR.
- Server lưu tên người gửi ở dạng đọc được để ghi vào ảnh xem trước. Lời chúc và QR thì mã hoá.
- Ô nhập tên người gửi đặt cạnh ô lời chúc.
- Bóc bao xong hiện đúng thiệp khách đã trang trí.
- Dưới QR có dòng "Chụp màn hình rồi chọn ảnh trong app ngân hàng".
- Link dùng mã ngẫu nhiên, không dùng tên. Trên story chỉ ghi tên web cạnh mã đỏ.
- Chỉ nhận QR chuyển tiền. Thiệp tự xoá sau 28/2/2027. Đặt trên Cloudflare.

## Tài yêu cầu thêm (25/12/2026)

- Màn tải QR hiện đúng mẫu vừa chọn, màn cuối hiện thiệp vừa làm, ảnh story là hình nhỏ bên cạnh nút tải.
- Mỗi mẫu có cảnh mở bao, phong bao, ảnh xem trước của link riêng (`src/card/scenes.ts`). Sửa cảnh xong thì chạy `npm run anh-link` để vẽ lại ảnh. Server lưu thêm mã mẫu (T0 tới T17) để chọn ảnh xem trước.
- Chạm vào mẫu là đi tiếp luôn, bỏ nút "Dùng mẫu này".
- Mẫu trống "Tự thiết kế", kéo được cả thẻ QR.
- Kéo thả sticker từ khay lên thiệp, viết chữ thẳng lên thiệp.
- Chỉnh lớp trên dưới cho từng hình, đưa được ra sau lưng nhân vật. QR luôn nằm trên cùng.
- 18 mẫu, 13 nền, 8 hiệu ứng động khách tự chọn.
- Gắn mặt khách vào nhân vật (dê trắng, dê bông, bé trai, bé gái, lân) hoặc cắt thành sticker, căn chỉnh bằng tay, không dùng AI. Ảnh thu nhỏ trên máy khách, mã hoá cùng thiệp, không hiện trên ảnh xem trước của link. Ảnh story và ảnh động thì có mặt, vì giống đúng tấm khách thiết kế. Thiệp có ảnh nặng tối đa khoảng 60KB, thiệp thường khoảng 2KB: xem lại dung lượng D1 trước khi ra mắt.
- Khuôn gắn mặt vẽ bằng `scripts/khuon-mat.py`: `big_<tên>.webp` (nhân vật đã bỏ mặt), `edge_<tên>.webp` (mũ, tóc, lông đè lên mép ảnh), `big_hole.webp` (lỗ mặt bầu dục to bằng cả cái đầu, năm nhân vật dùng chung nên căn một lần là vừa hết). Vừa chọn ảnh thì tự căn bằng cách dò màu da (`src/lib/findFace.ts`), không dùng AI.
- Hiệu ứng: phong bao 3D, thiệp nghiêng có chiều sâu, cánh đào rơi, chuyển màn mượt. Máy bật giảm chuyển động thì tắt hết.

## Để dành, chưa làm

Niêm phong thiệp chờ tới giao thừa có đếm ngược, và lắc điện thoại cho bao rơi. Đã từng có trong mockup nhưng Tài muốn flow đơn giản hơn.

## Đợt rà soát 25/12/2026

- Nhân Safari (mọi trình duyệt trên iPhone) sập khi chuyển cảnh sang màn chọn mẫu: ở đó đã thay bằng hiện dần, xem `src/router.tsx`.
- Ảnh nền đổi sang webp, bản jpg cũ cất ở `anh-goc/`. Màn chọn mẫu cuộn tới đâu tải hình tới đó.
- Nút lùi của điện thoại đóng màn căn mặt và màn quét thử, không văng ra ngoài (`src/lib/useBackClose.ts`).
- Bản nháp giữ 24 giờ trên máy khách (`src/card/useCard.ts`), trang đầu có "Làm tiếp thiệp đang dở" và "Xoá".
- Người gửi xoá được thiệp ở màn cuối hoặc khi mở lại link trên đúng máy đã tạo. Mã xoá nằm trên máy khách, server chỉ giữ dấu băm.
- Người nhận có nút "Báo xấu", gửi kèm khoá để mở ra xem. Xem và xử lý: `npm run bao-xau` (cách dùng ghi ở đầu `scripts/bao-xau.mjs`).
- Trang `/rieng-tu`. Đổi cách lưu dữ liệu thì phải sửa trang này theo.
- Bóc xong giữ nguyên nền của mẫu. Tiếng xé bao và nhạc tự viết, tạo bằng code (`src/motion/sound.ts`), không dùng nhạc của ai.
- Link ngắn `/<8 ký tự>`, xem `shared/code.ts`: từ mã tính ra chỗ cất và chìa mở, kho không lưu mã. Link cũ `/t/<id>#<khoá>` vẫn mở được. Đừng bật nhật ký truy cập ở Caddy, vì mã nằm trong đường dẫn.
- Trên màn hình gọi là "lì xì", không gọi là "thiệp".
- Ảnh story và ảnh động là đúng tấm lì xì khách thiết kế, chỉ đổi QR ngân hàng thành mã mở web màu đỏ. Vẽ trên máy khách: `src/lib/paintCard.ts` (dùng chung), `src/lib/story.ts`, `src/lib/gif.ts`. Ảnh động thêm hoa rơi, lì xì rơi (`src/card/loop.ts`).
- Nhạc kiểu hộp nhạc, chậm và nhỏ (Tài chê bản gảy đàn cũ là gắt). Nhạc chạy lặp lại tới khi rời trang hoặc bấm tắt; bấm bật lại là kêu ngay.
- `public/lop`: các lớp khung, nền vẽ sẵn để ghép ảnh, vẽ bằng `npm run anh-link -- lop`. Đổi mẫu hay nền thì phải vẽ lại.
- Mọi chữ trên mẫu đều bấm vào sửa được: viết bằng `Words` (`src/card/Words.tsx`), chữ đã sửa nằm ở `card.words`. Ảnh lưu đọc chữ qua `src/lib/paintWords.ts`. Thêm mẫu mới thì chữ cũng phải dùng `Words`.
- Dê trắng đã làm mập hơn bằng `scripts/de-map.py` (hình gốc ở `anh-goc/wgoat.webp`). Đổi hình trong `public/img` thì đặt tên mới, vì máy khách giữ hình cũ một ngày.
- Ảnh story, ảnh động, ảnh xem trước gọi trong web đều qua `src/lib/art.ts` để có dấu phiên bản, tránh ghép nền cũ với bố cục mới.
- Icon trên tab là bao lì xì, hình gốc `anh-goc/li-xi.svg`.
- Bấm vào đâu cũng hiện "lộc!" kèm tiếng gõ (`src/motion/tapLoc.ts`). Kéo thì không tính. Tắt loa ở màn nhận thì tiếng gõ cũng tắt.
