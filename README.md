# tapmyluck

Web thiệp lì xì Tết Đinh Mùi 2027.

## Dev

```
npm install        # lần đầu
npm start          # web kèm kho thiệp: http://localhost:5180
npm run dev        # mở thêm terminal thứ hai, sửa code thấy ngay: http://localhost:5181
npm run phone      # thay cho npm run dev, xem bằng điện thoại cùng Wi-Fi
```

`npm run dev` cần `npm start` đang chạy thì mới lưu được thiệp.

## Deploy

Đẩy lên `main` là tự kiểm tra, build và đưa lên VPS. Lỗi thì bản đang chạy vẫn giữ nguyên nếu lỗi ở bước kiểm tra hoặc build.

```
npm run build
git add .
git commit -m "mô tả ngắn"
git push
```

Cài một lần: `cai-cicd.ps1`. Chi tiết: `docs/dua-len-mang.md`.
