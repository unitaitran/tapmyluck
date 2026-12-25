"""Làm khuôn gắn mặt khách cho 5 nhân vật: big_<tên> (hình đã bỏ mặt), edge_<tên> (tóc, lông, mũ, bóng đè lên mép ảnh)
và big_hole dùng chung. Mặt to bằng cả cái đầu, mũ đội lên trán. Lỗ mặt của mọi nhân vật cùng một dáng nên khách căn một lần là vừa tất cả.
Chạy: python scripts/khuon-mat.py (cần Pillow, numpy)"""
import math, random, sys
import numpy as np
from PIL import Image, ImageChops, ImageDraw, ImageFilter

DIR = 'public/img/'
RX, RY = 0.40, 0.474   # lỗ mặt, tính theo cạnh ô vuông chứa ảnh
S = 480               # cỡ hình khuôn
K = 3                 # vẽ to gấp ba rồi thu lại cho mịn
rnd = random.Random(27)

def ellipse(size, cx, cy, rx, ry, soft=0):
    m = Image.new('L', size, 0)
    ImageDraw.Draw(m).ellipse((cx - rx, cy - ry, cx + rx, cy + ry), fill=255)
    return m.filter(ImageFilter.GaussianBlur(soft)) if soft else m

def strand(d, x, y, a, length, width, col, bend=0.0):
    left, right = [], []
    for i in range(8):
        t = i / 7
        w = width * (1 - t) ** 0.75
        nx, ny = -math.sin(a + bend * t), math.cos(a + bend * t)
        left.append(((x + nx * w) * K, (y + ny * w) * K)); right.append(((x - nx * w) * K, (y - ny * w) * K))
        x += math.cos(a + bend * t) * length / 7; y += math.sin(a + bend * t) * length / 7
    d.polygon(left + right[::-1], fill=tuple(int(max(0, min(255, c))) for c in col) + (255,))

class Head:
    def __init__(self, name, src, cx, cy, ry):
        self.name, self.cx, self.cy = name, cx, cy
        self.box = ry / RY; self.rx, self.ry = RX * self.box, ry
        self.base = Image.open(DIR + src).convert('RGBA'); self.size = self.base.size
        self.L, self.T = cx - self.box / 2, cy - self.box / 2
        self.big = Image.new('RGBA', (self.size[0] * K, 640 * K), (0, 0, 0, 0)); self.d = ImageDraw.Draw(self.big)

    def point(self, a, grow=0.0):
        return self.cx + math.cos(a) * (self.rx + grow), self.cy + math.sin(a) * (self.ry + grow), math.atan2(math.sin(a) / self.ry, math.cos(a) / self.rx)

    def layer(self):
        im = self.big.resize((self.size[0], 640), Image.LANCZOS)
        full = Image.new('RGBA', self.size, (0, 0, 0, 0)); full.paste(im, (0, 0))
        return full

    def save(self, ring, keep=None, shadow=(62, 34, 26), depth=0.55, drop=0.0, front=None):
        if keep: ring.putalpha(ImageChops.multiply(ring.getchannel('A'), keep))
        if drop:   # lông hắt bóng nhẹ xuống đầu
            b = Image.new('RGBA', self.size, shadow + (0,))
            b.putalpha(ImageChops.multiply(ring.getchannel('A').filter(ImageFilter.GaussianBlur(7)).point(lambda v: int(v * drop)), self.base.getchannel('A')))
            self.base.alpha_composite(b)
        body = self.base.copy(); body.alpha_composite(ring)
        if front: body.alpha_composite(front)
        body.save(DIR + 'big_' + self.name + '.webp', quality=88, method=6)
        # Bóng của tóc, lông đổ lên mặt: đậm ở trên, chỉ nằm trong lỗ
        hole = ellipse(self.size, self.cx, self.cy, self.rx + 1, self.ry + 1, 1)
        out = ImageChops.invert(ellipse(self.size, self.cx, self.cy + 5, self.rx, self.ry, 9))
        cast = ImageChops.lighter(ImageChops.offset(ring.getchannel('A'), 0, 6).filter(ImageFilter.GaussianBlur(7)), out).point(lambda v: int(v * depth))
        over = Image.new('RGBA', self.size, shadow + (0,)); over.putalpha(ImageChops.multiply(cast, hole))
        over.alpha_composite(ring)
        if front: over.alpha_composite(front)
        b = (self.L, self.T, self.L + self.box, self.T + self.box)
        over = over.resize((S, S), Image.LANCZOS, box=b)
        # Ngoài mép lỗ thì thân đã có sẵn lông, tóc rồi
        near = ellipse((S, S), S / 2, S / 2, (RX + 0.035) * S, (RY + 0.035) * S, 4)
        over.putalpha(ImageChops.multiply(over.getchannel('A'), near))
        over.save(DIR + 'edge_' + self.name + '.webp', quality=86, method=6)
        print(self.name, 'at: [%.4f, %.4f, %.4f]' % (self.L / self.size[0], self.T / self.size[1], self.box / self.size[0]))

    def fur(self, out, tone, inner=(9, 20), n=900, layers=10, size=(15, 27)):
        """Vành lông mọc từ mép lỗ toả ra ngoài, thêm lớp tơ ngắn rủ vào mép ảnh"""
        for layer in range(layers):
            grow = out * (1 - layer / (layers - 1)) - 1
            for i in range(n):
                a = 2 * math.pi * (i + rnd.random()) / n
                x, y, o = self.point(a, grow + rnd.uniform(-3, 3))
                c = np.array(tone(x, y, a)) * rnd.gauss(1.0 - 0.05 * (layer % 3 == 1), 0.035)
                strand(self.d, x, y, o + rnd.uniform(-0.45, 0.45), rnd.uniform(*size), rnd.uniform(0.9, 2.0), c, rnd.uniform(-0.6, 0.6))
        for i in range(int(n * 1.5)):
            a = 2 * math.pi * (i + rnd.random()) / (n * 1.5)
            x, y, o = self.point(a, rnd.uniform(3, 8))
            side = rnd.choice((-1, 1)) * rnd.uniform(0.35, 1.15)
            c = np.array(tone(x, y, a)) * rnd.gauss(1.0, 0.04)
            strand(self.d, x, y, o + math.pi + side, rnd.uniform(*inner), rnd.uniform(0.8, 1.7), c, -side * rnd.uniform(0.2, 0.7))

HAIR = [(38, 27, 33), (46, 34, 41), (58, 44, 52), (72, 56, 66)]
def hair(h, edge, roots, fringe, tips, top, n=2600):
    """Tóc hai bên ôm mặt và mái. edge(y): mép ngoài của tóc, roots(dx): chân mái, tips: cuối tóc"""
    # Lót nền tóc trước cho kín
    pts = []
    ys = list(range(top, tips - 9, 2))
    for y in ys: pts.append((h.cx - edge(y), y))
    for y in ys[::-1]: pts.append((h.cx + edge(y), y))
    base = Image.new('L', h.big.size, 0); bd = ImageDraw.Draw(base)
    bd.polygon([(x * K, y * K) for x, y in pts], fill=255)
    bd.ellipse([v * K for v in (h.cx - h.rx, h.cy - h.ry, h.cx + h.rx, h.cy + h.ry)], fill=0)
    h.big.paste(HAIR[1] + (255,), (0, 0), base)
    for i in range(n):
        side = 1 if i % 2 else -1
        y = rnd.uniform(top - 10, tips - 26)
        t = max(-1, min(1, (y - h.cy) / h.ry))
        near = h.rx * math.sqrt(1 - t * t) + 2
        far = edge(y) - 2
        if far <= near: continue
        q = rnd.random() ** 0.9
        x = near + (far - near) * q
        ahead = min(tips, y + 34)
        if y > tips - 44 and rnd.random() < 0.3: y -= rnd.uniform(4, 16)
        t2 = max(-1, min(1, (ahead - h.cy) / h.ry))
        goal = (h.rx * math.sqrt(1 - t2 * t2)) * (1 - q) + edge(ahead) * q
        a = math.atan2(34, goal - x)
        glow = math.exp(-((y - h.cy + 70) / 42) ** 2) * 0.5 + (1 - q) * 0.1
        c = HAIR[min(3, int(rnd.random() * 2.2 + glow * 2.4))]
        if side < 0: a = math.pi - a
        strand(h.d, h.cx + side * x, y, a, rnd.uniform(26, 46), rnd.uniform(1.0, 2.3), c, rnd.uniform(-0.12, 0.12))
    # Vài sợi mai rủ lên má
    for i in range(150):
        side = 1 if i % 2 else -1
        a = rnd.uniform(-0.95, 0.35)
        x, y = h.cx + side * math.cos(a) * (h.rx + 4), h.cy + math.sin(a) * (h.ry + 4)
        lean = rnd.uniform(0.02, 0.32) + max(0, a) * 0.5
        strand(h.d, x, y, math.pi / 2 + side * lean, rnd.uniform(18, 40), rnd.uniform(0.9, 1.9), rnd.choice(HAIR[:3]), side * rnd.uniform(-0.3, 0.1))
    # Mái
    span = fringe[0]
    for layer in range(5):
        for i in range(190):
            u = -1 + 2 * (i + rnd.random()) / 190
            x = h.cx + u * span
            y = roots(u * span)
            long = fringe[1] + (fringe[2] - fringe[1]) * abs(u) ** 1.6
            strand(h.d, x, y, math.pi / 2 - u * 0.28 + rnd.uniform(-0.1, 0.1), long * rnd.uniform(0.72, 1.12), rnd.uniform(1.3, 2.8), HAIR[min(3, int(rnd.random() * 2.6 + (layer == 2)))], u * 0.12 + rnd.uniform(-0.12, 0.12))

def outline(pts):
    """Mép ngoài của tóc, lượn mềm qua các điểm (hàng, nửa bề rộng)"""
    ys = np.arange(pts[0][0], pts[-1][0] + 1)
    w = np.convolve(np.pad(np.interp(ys, *zip(*pts)), 14, mode='edge'), np.ones(29) / 29, 'valid')
    return lambda y: float(np.interp(y, ys, w))

def rub_out(im, shape):
    im.putalpha(ImageChops.multiply(im.getchannel('A'), ImageChops.invert(shape)))

def collar(im, col, cx=449):
    """Áo nối lên dưới cằm, vì cái đầu cũ tròn và to hơn"""
    c = Image.new('RGBA', im.size, (0, 0, 0, 0)); d = ImageDraw.Draw(c)
    d.ellipse((cx - 118, 512, cx + 118, 640), fill=tuple(int(v * 0.8) for v in col) + (255,))
    c = c.filter(ImageFilter.GaussianBlur(1.2)); c.alpha_composite(im); return c

def light(x, y, h, wide=190):
    return max(0.0, min(1.0, 0.42 + 0.34 * (x - h.cx) / wide + 0.5 * (y - h.cy) / wide))
mix = lambda a, b, t: [p + (q - p) * t for p, q in zip(a, b)]

def part(im, mask, dx=0, dy=0):
    """Lấy riêng một phần hình rồi dời chỗ"""
    c = im.copy(); c.putalpha(ImageChops.multiply(mask, im.getchannel('A')))
    out = Image.new('RGBA', im.size, (0, 0, 0, 0)); out.paste(c, (dx, dy)); return out

def gray(b, soft=0.7):
    return Image.fromarray((b * 255).astype('uint8')).filter(ImageFilter.GaussianBlur(soft))

def grid(im):
    yy, xx = np.mgrid[0:im.height, 0:im.width]
    return np.asarray(im).astype(int), yy, xx

def behead(im):
    """Bỏ cả cái đầu cũ, chỉ giữ từ cổ áo xuống"""
    b = im.copy(); _, yy, xx = grid(im)
    rub_out(b, gray((yy < 522) | (((xx - 449) / 196) ** 2 + ((yy - 392) / 163) ** 2 < 1))); return b

UP = 34   # mũ, sừng nhấc lên để hở nhiều mặt hơn
def kid(name): return Head(name, name + '.webp', 449, 368, 180)

def boy():
    h = kid('boy'); im = h.base; px, yy, xx = grid(im)
    cloth = (yy < 312) & (((px[..., 0] - px[..., 1] > 62) & (px[..., 0] > 95)) | ((px[..., 2] < 125) & (px[..., 0] > 170)))
    hat = part(im, Image.fromarray((cloth * 255).astype('uint8')).filter(ImageFilter.MaxFilter(9)).filter(ImageFilter.MinFilter(9)).filter(ImageFilter.GaussianBlur(0.7)), dy=-UP)
    h.base = collar(behead(im), (214, 68, 66))
    # Tóc ngắn: phồng ở thái dương rồi ôm dần vào quai hàm
    edge = outline([(206, 150), (240, 176), (300, 184), (360, 180), (410, 170), (450, 154), (482, 128)])
    hair(h, edge, lambda dx: 232 - UP + 50 * (dx / 145) ** 2, (140, 30, 40), 482, 206)
    h.save(h.layer(), front=hat)

def girl():
    h = kid('girl'); im = h.base; px, yy, xx = grid(im)
    flowers = Image.new('L', im.size, 0)
    pink = (px[..., 0] > 140) & ((px[..., 2] >= px[..., 1] - 4) | (px[..., 2] < 125))
    for x, y, r in ((299, 266, 40), (326, 302, 25), (599, 266, 40), (572, 302, 25)): flowers = ImageChops.lighter(flowers, ellipse(im.size, x, y, r, r))
    flowers = ImageChops.multiply(flowers, Image.fromarray((pink * 255).astype('uint8')).filter(ImageFilter.MaxFilter(5)).filter(ImageFilter.MinFilter(7)).filter(ImageFilter.GaussianBlur(0.7)))
    pins = part(im, flowers, dy=-UP - 4)
    crown = part(im, gray((yy < 262) | ((abs(xx - 449) > 186) & (yy < 300) & (((abs(xx - 449) - 169) / 73) ** 2 + ((yy - 224) / 66) ** 2 < 1)), 3), dy=-UP)
    h.base = collar(behead(im), (240, 190, 74))
    edge = outline([(214, 200), (330, 197), (430, 194), (490, 184), (525, 166), (540, 150)])
    hair(h, edge, lambda dx: 208 + 16 * (dx / 150) ** 2, (150, 58, 66), 540, 222, 3200)
    crown.alpha_composite(pins); h.save(h.layer(), front=crown)

def plush():
    h = kid('plush'); im = h.base; px, yy, xx = grid(im)
    r, g, b = px[..., 0], px[..., 1], px[..., 2]
    near = (yy > 160) & (yy < 268) & (abs(xx - 449) < 140) & (yy < 236 + 34 * ((xx - 449) / 130.0) ** 2)
    hat = near & ((g > r + 8) | ((r - b > 85) & (yy > 215)) | (((xx - 451) / 34) ** 2 + ((yy - 200) / 34) ** 2 < 1) & (r > g + 25))
    hat = Image.fromarray((hat * 255).astype('uint8')).filter(ImageFilter.MaxFilter(7)).filter(ImageFilter.MinFilter(7)).filter(ImageFilter.GaussianBlur(0.7))
    head = part(im, gray((yy < 335) & (abs(xx - 449) < np.where(yy < 262, 400, np.where(yy < 286, 200, 178))), 1.5), dy=-UP)
    ears = [part(im, gray((yy > 270) & (yy < 440) & ((xx - 449) * side > 186), 1), dx=-10 * side, dy=-14) for side in (-1, 1)]
    h.base = behead(im)
    for e in ears + [head]: h.base.alpha_composite(e)
    tone = lambda x, y, a: mix((255, 249, 238), (222, 176, 154), light(x, y, h) ** 1.5)
    h.fur(19, tone, inner=(8, 17), size=(13, 25))
    h.save(h.layer(), shadow=(92, 52, 38), depth=0.5, front=part(im, hat, dy=-UP))

def lion():
    h = Head('lion', 'lion.webp', 446, 420, 172); im = h.base; src = im.copy()
    px = np.asarray(im).astype(float); yy, xx = np.mgrid[0:im.height, 0:im.width]
    # Xoá mắt mũi: lấy lại màu đỏ của mặt lân theo chỗ sáng tối, thêm hạt giấy
    ell = lambda cx, cy, r, q=None: ((xx - cx) / r) ** 2 + ((yy - cy) / (q or r)) ** 2 <= 1
    face = ell(446, 400, 185, 180) & (yy > 300) & (yy < 575)
    drawn = ell(329, 359, 96) | ell(568, 359, 96) | ell(450, 480, 78, 54) | ell(240, 494, 52) | ell(651, 494, 52)
    good = face & ~drawn & (px[..., 0] > 120) & (px[..., 1] < 110)
    u, v = (xx - 446) / 200, (yy - 430) / 200
    terms = np.stack([np.ones_like(u), u, v, u * u, v * v, u * v, u ** 2 * v, v ** 3, u ** 4], -1)
    grain = np.random.RandomState(4).normal(0, 1, (im.height, im.width))
    grain = np.asarray(Image.fromarray((grain * 40 + 128).clip(0, 255).astype('uint8')).filter(ImageFilter.GaussianBlur(1.3))).astype(float) - 128
    fill = np.zeros_like(px[..., :3])
    for i in range(3):
        k, *_ = np.linalg.lstsq(terms[good], px[..., i][good], rcond=None)
        fill[..., i] = terms @ k + grain * 0.5
    red = Image.fromarray(fill.clip(0, 255).astype('uint8')).convert('RGBA')
    hide = Image.fromarray(((ell(329, 359, 93) | ell(568, 359, 93) | ell(450, 480, 74, 50)) * 255).astype('uint8')).filter(ImageFilter.GaussianBlur(3))
    white = (px[..., :3].min(-1) > 135) & (yy < 330) & ~ell(329, 359, 90) & ~ell(568, 359, 90)
    hide = ImageChops.multiply(hide, ImageChops.invert(Image.fromarray((white * 255).astype('uint8'))))
    im.paste(red, (0, 0), hide)
    # Mắt nhỏ lại, dạt ra hai bên cho mặt khách nằm giữa
    for cx, to in ((329, 236), (568, 656)):
        r = 90; eye = src.crop((cx - r, 359 - r, cx + r, 359 + r)); eye.putalpha(ellipse(eye.size, r, r, 87, 87, 0.8))
        q = 50; eye = eye.resize((q * 2, q * 2), Image.LANCZOS)
        sh = Image.new('RGBA', im.size, (70, 5, 10, 0)); sh.putalpha(ellipse(im.size, to, 382, q - 2, q - 2, 6).point(lambda v: int(v * 0.4)))
        im.alpha_composite(sh); im.alpha_composite(eye, (to - q, 376 - q))
    tone = lambda x, y, a: mix((255, 253, 248), (205, 190, 182), light(x, y, h) ** 1.4)
    h.fur(4, tone, inner=(7, 14), n=760, layers=6, size=(11, 19))
    h.save(h.layer(), shadow=(70, 10, 12), depth=0.5, drop=0.45)

def wgoat():
    h = Head('wgoat', 'wgoat2.webp', 538, 320, 168); im = h.base; goat = im.copy(); _, yy, xx = grid(im)
    # Tai phải lấy theo tai trái cho cân, sừng nhấc lên khỏi viền lông
    ear = part(goat, gray((xx < 440) & (yy > 180) & (yy < 296), 1)).transpose(Image.FLIP_LEFT_RIGHT)
    horns = part(goat, gray(yy < 166, 2), dy=-32)
    rub_out(im, gray((yy < 170) | ((xx > 640) & (yy < 330)), 1))
    b = (460, 40, 700, 160); big = horns.crop(b).resize((312, 156), Image.LANCZOS)
    im.alpha_composite(big, (424, 14)); im.alpha_composite(part(ear, ear.getchannel('A'), dx=2 * 538 - im.width))
    # Xoá mõm: lấy lông lưng bên cạnh đắp sang
    patch = goat.crop((250, 420, 440, 590)); soft = Image.new('L', patch.size, 0)
    ImageDraw.Draw(soft).rounded_rectangle((16, 14, 172, 150), 40, fill=255); soft = soft.filter(ImageFilter.GaussianBlur(9))
    im.paste(patch, (376, 414), ImageChops.multiply(soft, patch.getchannel('A')))
    rgb = np.asarray(goat.convert('RGB').filter(ImageFilter.GaussianBlur(16))).astype(float)
    def tone(x, y, a):
        c = rgb[int(h.cy + math.sin(a) * h.ry * 0.8), int(h.cx + math.cos(a) * h.rx * 0.86)].mean()
        g = max(c, 170) * 0.5 + 236 * 0.5
        return np.array([1.0, 0.98, 0.94]) * g * (1.15 - 0.19 * light(x, y, h, 170))
    h.fur(14, tone, inner=(9, 19), n=760, layers=9, size=(16, 32))
    h.save(h.layer(), shadow=(66, 52, 42), depth=0.5, drop=0.3)

for f in (boy, girl, plush, lion, wgoat):
    if len(sys.argv) < 2 or f.__name__ in sys.argv[1:]: f()
mask = Image.new('RGBA', (S, S), (0, 0, 0, 0)); mask.putalpha(ellipse((S, S), S / 2, S / 2, RX * S + 2, RY * S + 2, 1.2))
mask.save(DIR + 'big_hole.webp', lossless=True)
