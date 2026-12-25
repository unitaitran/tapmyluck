CREATE TABLE cards (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,      -- tên người gửi, đọc được, để ghi vào ảnh xem trước
  data TEXT NOT NULL,      -- thiệp đã mã hoá, server không có khoá
  expires INTEGER NOT NULL -- mili giây
) WITHOUT ROWID;
CREATE INDEX cards_expires ON cards (expires);
