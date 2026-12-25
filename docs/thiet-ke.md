# Thiết kế

## Màu và font

| Dùng cho | Giá trị |
|---|---|
| Đỏ chính (nút, tiêu đề) | `#A30F16` |
| Đỏ đậm (mã mở web) | `#8E0F16` |
| Nền giấy, chữ trên đỏ | `#FBF1DF` |
| Chữ | `#2A0F0B` |
| Vàng | `#F3C766` |
| Viền nhũ vàng | `#D9A648` |

- Tiêu đề và nút: **Phudu** (800, 900). Chữ thường: **Archivo** (400, 600). Mẫu câu đối dùng **Charm** 700, mẫu dê bông dùng **Lexend** 600. Tất cả có trên Google Fonts và đủ dấu tiếng Việt.
- Góc vuông, không bo tròn. Mỗi màn một nút chính to, lựa chọn phụ nhỏ hơn hoặc là dòng chữ.

## Khung thiệp

Thiệp là khung 390x520 (tỉ lệ 3:4). Mọi toạ độ dưới đây tính theo khung này. Thứ tự lớp từ dưới lên: nền, nhân vật, sticker, thẻ QR, lớp tay hoặc môi, thanh công cụ.

## Nhân vật cầm QR

Mỗi nhân vật có hai hình cùng kích thước, đặt chồng khít: hình thân ở dưới thẻ QR, hình tay hoặc môi ở trên để trông như đang cầm hoặc ngậm thật.

| Nhân vật | Thân | Lớp trên | Vị trí thân (trái, trên, rộng, cao) | Thẻ QR: trên, góc |
|---|---|---|---|---|
| Bé trai | `boy.webp` | `hands.webp` | 10, 104, 370, 404 | 326, -2° |
| Bé gái | `girl.webp` | `hands.webp` | 10, 104, 370, 404 | 326, 2° |
| Dê bông | `plush.webp` | `plushpaws.webp` | 10, 104, 370, 404 | 322, 0° |
| Lân | `lion.webp` | `lionlip.webp` | 0, 60, 390, 426 | 332, -2° |
| Dê trắng | `wgoat.webp` | `wlip.webp` | -26, 26, 410, 709 | 256, -4° |

- Thẻ QR rộng 140, đặt trái 125, phóng từ 92% đến 108%.
- Riêng lớp tay (`hands`, `plushpaws`) phải tách đôi trái phải và đẩy mỗi bên ra 22px, nếu không ngón tay sẽ che mã.

## Sticker (`s_*.webp`, 20 món)

dao cành đào, mai cành mai, hoadao, hoamai, thetreo thẻ treo cành đào, lantern đèn lồng, phao dây pháo, lixi bao lì xì, banhchung, duahau dưa hấu, quat quả quất, keo kẹo Tết, quat_giay quạt giấy, may mây, detrang dê trắng, debong dê bông, và 4 sticker chữ: t_loc, t_cmnm, t_phat, t_an.

Chạm để dán, kéo để dời, chọn thì hiện thanh nhỏ lại, to lên, xoay, xoá. Mở màn này ra đã có sẵn bé trai và vài sticker, không để thiệp trống.

## Nền

`t_plush.webp` đồi hoa đào, `t_day.webp` vườn đào, `t_night.webp` đêm pháo hoa, `redpaper.webp` giấy đỏ, `t_lacquer.webp` sơn mài, `paper.webp` giấy dó.

## 6 mẫu có sẵn

T1 Dê ngậm lộc, T2 Câu đối sơn mài, T4 Nhũ vàng, T6 Dê bông: có QR. T3 Tranh dân gian, T5 Đêm giao thừa: chỉ lời chúc. Bản sửa được là `mockup/T1.html` đến `T6.html`. `E1` đến `E4` là ví dụ thiệp khách tự trang trí.

## Nguồn ảnh

Ảnh chụp lấy từ WordPress Photo Directory, giấy phép CC0:

- Dê trắng: https://wordpress.org/photos/photo/7536a717f9/ (tác giả stevenchacon06)
- Hoa đào: https://wordpress.org/photos/photo/276262a8d1/
- Pháo hoa: https://wordpress.org/photos/photo/71365c5b17/

Đây là bản chụp từ trình duyệt, đủ cho mockup. Khi ra mắt nên tải ảnh gốc ở các link trên để nét hơn. Thành phố trong ảnh đêm không phải ở Việt Nam. Các hình còn lại (bé trai, bé gái, lân, dê bông, sticker, phong bao) được vẽ riêng cho dự án.
