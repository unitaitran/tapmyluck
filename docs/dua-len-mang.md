# Đưa tapmyluck lên mạng

## Cách đang dùng: VPS 103.74.103.134

VPS này trước chạy Threadrop. `worker/index.ts` giữ nguyên, `deploy/server.ts` cho nó chạy bằng Node và SQLite.

- `.\cai-cicd.ps1`: chạy một lần, sau đó cứ push lên `main` là tự deploy (`.github/workflows/deploy.yml`). Tên miền nằm ở `deploy/ten-mien.txt`, sửa rồi push là đổi.
- `.\len-vps.ps1`: đường dự phòng, deploy thẳng từ máy: dựng, sao lưu rồi dừng Threadrop, bật TapMyLuck. Lỗi thì tự bật lại Threadrop. Lần sau sửa web cũng chạy lệnh này.
- Có tên miền thì trỏ bản ghi A về VPS trước, rồi mới đổi.
- `.\don-threadrop.ps1`: tải bản sao lưu về `D:\threadrop-backup` rồi xoá hẳn dữ liệu Threadrop trên VPS.
- `.\deploy\bao-xau.ps1`: xem và xử lý thiệp bị báo xấu trên VPS.

Đừng chạy `deploy-threadrop.ps1` hay đẩy code lên nhánh `feature/deploy` của P-115 nữa, vì sẽ tranh cổng 80 và 443.

## Cách khác: Cloudflare

Cần tài khoản Cloudflare (gói miễn phí là chạy được) và tên miền.

1. `npx wrangler login`: Tài tự đăng nhập trong trình duyệt.
2. `npx wrangler d1 create openmyluck`, dán `database_id` nhận được vào `wrangler.jsonc`.
3. `npx wrangler d1 migrations apply openmyluck --remote`
4. Có tên miền thì điền `VITE_SITE_URL` trong `.env`, để link trang chủ có ảnh xem trước.
5. `npm run build`, rồi `npx wrangler deploy`
6. Gắn tên miền cho Worker trong trang quản lý Cloudflare.

Mã trên ảnh story trỏ về đúng địa chỉ lúc khách tạo thiệp, nên gắn tên miền xong rồi mới mời khách. Đổi tên miền sau đó thì phải giữ tên cũ còn chạy.

## Thử trước khi mở cho khách

Thử trên cả iPhone và Android, trong trình duyệt của Mess, Zalo, Instagram, TikTok:

- Gửi link qua từng app rồi bấm mở. Nếu app cắt mất phần sau dấu `#`, web báo "Link bị thiếu rồi".
- Chọn ảnh QR từ thư viện ảnh.
- Kéo sticker, chụm hai ngón.
- Sao chép link, lưu ảnh story.
- Chụp màn hình QR rồi mở bằng app ngân hàng thật.
- Bấm "Bóc bao" xem có tiếng không, tắt tiếng có im không.
- Thoát ra app ngân hàng rồi quay lại, thiệp đang làm phải còn.

## Sau khi ra mắt

Mỗi ngày chạy `npm run bao-xau` để xem thiệp bị báo xấu. Thiệp vi phạm: `npm run bao-xau -- xoa <mã>`. Thiệp không sao: `npm run bao-xau -- bo <mã>`.
