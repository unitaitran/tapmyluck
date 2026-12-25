-- Dấu băm của mã xoá. Mã thật chỉ nằm trên máy người gửi
ALTER TABLE cards ADD COLUMN del TEXT NOT NULL DEFAULT '';
-- Người báo xấu gửi kèm khoá để mở ra xem được thiệp
CREATE TABLE reports (
  card TEXT NOT NULL,
  key TEXT NOT NULL,
  reason TEXT NOT NULL,
  at INTEGER NOT NULL
);
CREATE INDEX reports_card ON reports (card);
