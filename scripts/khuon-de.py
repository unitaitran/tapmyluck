"""Làm khuôn lông để gắn mặt khách vào dê trắng: wgoat_face, mask_wgoat, shade_wgoat.
Chạy: python scripts/khuon-de.py (cần Pillow, numpy)"""
import math, random
import numpy as np
from PIL import Image, ImageChops, ImageDraw, ImageFilter

random.seed(27)
DIR = 'public/img/'
goat = Image.open(DIR + 'wgoat2.webp').convert('RGBA')
CX, CY, RX, RY = 538, 322, 111, 141   # lỗ để mặt, theo pixel của wgoat
OUT = 34                              # bề dày vành lông
BOX = 300                             # ô vuông chứa mặt
K = 3                                 # vẽ to gấp ba rồi thu lại cho mịn

# Xoá mõm: lấy lông lưng bên cạnh đắp sang
patch = goat.crop((250, 420, 440, 590))
soft = Image.new('L', patch.size, 0)
ImageDraw.Draw(soft).rounded_rectangle((16, 14, 172, 150), 40, fill=255)
soft = soft.filter(ImageFilter.GaussianBlur(9))
body = goat.copy()
body.paste(patch, (376, 414), ImageChops.multiply(soft, patch.getchannel('A')))

# Màu lông theo chỗ: mờ thật mạnh để còn mỗi sáng tối
rgb = np.asarray(goat.convert('RGB').filter(ImageFilter.GaussianBlur(16))).astype(float)

def tone(a):
    x = int(CX + math.cos(a) * RX * 0.86); y = int(CY + math.sin(a) * RY * 0.8)
    c = rgb[y, x]
    grey = c.mean()
    # Quanh mũi và mắt hơi sẫm, kéo về màu lông trắng
    return np.array([1.0, 0.985, 0.95]) * (max(grey, 180) * 0.35 + 236 * 0.65)

def strand(d, x, y, a, length, width, col, bend):
    pts = []
    for i in range(7):
        t = i / 6
        b = a + bend * t
        pts.append((x + math.cos(b) * length * t, y + math.sin(b) * length * t, width * (1 - t) ** 0.8))
    left, right = [], []
    nx, ny = -math.sin(a), math.cos(a)
    for px, py, w in pts:
        left.append(((px + nx * w) * K, (py + ny * w) * K)); right.append(((px - nx * w) * K, (py - ny * w) * K))
    d.polygon(left + right[::-1], fill=col)

ring = Image.new('RGBA', (goat.width * K, 700 * K), (0, 0, 0, 0))
d = ImageDraw.Draw(ring)
for layer in range(9):                      # ngoài vẽ trước, trong đè lên
    grow = OUT * (1 - layer / 8) * 0.62 - 3
    for i in range(700):
        a = 2 * math.pi * (i + random.random()) / 700
        # Phía dưới lông dài và rủ hơn
        x = CX + math.cos(a) * (RX + grow); y = CY + math.sin(a) * (RY + grow)
        out = math.atan2(math.sin(a) / RY, math.cos(a) / RX) + random.uniform(-0.38, 0.38)
        shade = random.gauss(0.99 - 0.05 * (layer in (1, 4)), 0.04) * (1.05 - 0.13 * max(0, math.sin(a)))
        c = np.clip(tone(a) * shade, 0, 250).astype(int)
        strand(d, x, y, out, random.uniform(15, 27) + 5 * max(0, math.sin(a)), random.uniform(0.8, 1.8), (*c, 255), random.uniform(-0.5, 0.5))
ring = ring.resize((goat.width, 700), Image.LANCZOS).filter(ImageFilter.GaussianBlur(0.6))

# Bóng rất nhẹ của vành lông xuống đầu dê
drop = Image.new('RGBA', ring.size, (70, 55, 45, 0))
drop.putalpha(ring.getchannel('A').filter(ImageFilter.GaussianBlur(7)).point(lambda v: int(v * 0.3)))
head = Image.new('RGBA', goat.size); head.paste(drop, (0, 3))
head.putalpha(ImageChops.multiply(head.getchannel('A'), body.getchannel('A')))
body.alpha_composite(head)
body.alpha_composite(ring)
body.save(DIR + 'wgoat_face.webp', quality=88, method=6)

# Khuôn mặt: mép là chân lông lởm chởm chĩa vào trong
S = 360; f = S / BOX; c = S / 2
hole = Image.new('L', (S * K, S * K), 0)
h = ImageDraw.Draw(hole)
h.ellipse([(c - (RX + 2) * f) * K, (c - (RY + 2) * f) * K, (c + (RX + 2) * f) * K, (c + (RY + 2) * f) * K], fill=255)
for i in range(420):
    a = 2 * math.pi * (i + random.random()) / 420
    x = c + math.cos(a) * (RX + 4) * f; y = c + math.sin(a) * (RY + 4) * f
    strand(h, x, y, math.atan2(math.sin(a) / RY, math.cos(a) / RX) + math.pi + random.uniform(-0.5, 0.5), random.uniform(7, 17), random.uniform(1, 2), 0, random.uniform(-0.4, 0.4))
hole = hole.resize((S, S), Image.LANCZOS)
mask = Image.new('RGBA', (S, S), (0, 0, 0, 0)); mask.putalpha(hole)
mask.save(DIR + 'mask_wgoat.webp', lossless=True)
edge = ImageChops.multiply(ImageChops.invert(hole.filter(ImageFilter.GaussianBlur(13))), hole)
shade = Image.new('RGBA', (S, S), (74, 52, 40, 0)); shade.putalpha(edge.point(lambda v: int(min(255, v * 0.95))))
shade.save(DIR + 'shade_wgoat.webp', quality=88)
print('at', [round((CX - BOX / 2) / goat.width, 4), round((CY - BOX / 2) / goat.height, 4), round(BOX / goat.width, 4)])
