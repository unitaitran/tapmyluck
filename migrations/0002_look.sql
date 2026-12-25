-- Mẫu thiệp, ví dụ T8, để chọn ảnh xem trước của link. Không nói gì về người gửi
ALTER TABLE cards ADD COLUMN look TEXT NOT NULL DEFAULT '';
