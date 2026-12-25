"""Làm khuôn gắn mặt khách cho 5 nhân vật: <tên>_open (hình đã bỏ mặt), rim_<tên> (tóc, lông, bóng đè lên mép ảnh)
và face_hole dùng chung. Lỗ mặt của mọi nhân vật cùng một dáng nên khách căn một lần là vừa tất cả.
Chạy: python scripts/khuon-mat.py (cần Pillow, numpy)"""
import math, random, sys
import numpy as np
from PIL import Image, ImageChops, ImageDraw, ImageFilter

DIR = 'public/img/'
RX, RY = 0.36, 0.46   # lỗ mặt, tính theo cạnh ô vuông chứa ảnh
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
        body.save(DIR + self.name + '_open.webp', quality=88, method=6)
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
        over.save(DIR + 'rim_' + self.name + '.webp', quality=86, method=6)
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
def hair(h, edge, roots, fringe, tips, n=2600):
    """Tóc hai bên ôm mặt và mái. edge(y): mép ngoài của tóc, roots(dx): chân mái, tips: cuối tóc"""
    # Lót nền tóc trước cho kín
    pts = []
    ys = list(range(256, tips + 1, 2))
    for y in ys: pts.append((h.cx - edge(y), y))
    for y in ys[::-1]: pts.append((h.cx + edge(y), y))
    base = Image.new('L', h.big.size, 0); bd = ImageDraw.Draw(base)
    bd.polygon([(x * K, y * K) for x, y in pts], fill=255)
    bd.ellipse([v * K for v in (h.cx - h.rx, h.cy - h.ry, h.cx + h.rx, h.cy + h.ry)], fill=0)
    h.big.paste(HAIR[1] + (255,), (0, 0), base)
    for i in range(n):
        side = 1 if i % 2 else -1
        y = rnd.uniform(245, tips - 26)
        t = max(-1, min(1, (y - h.cy) / h.ry))
        near = h.rx * math.sqrt(1 - t * t) + 2
        far = edge(y) - 2
        if far <= near: continue
        q = rnd.random() ** 0.9
        x = near + (far - near) * q
        ahead = min(tips, y + 34)
        t2 = max(-1, min(1, (ahead - h.cy) / h.ry))
        goal = (h.rx * math.sqrt(1 - t2 * t2)) * (1 - q) + edge(ahead) * q
        a = math.atan2(34, goal - x)
        glow = math.exp(-((y - 330) / 42) ** 2) * 0.5 + (1 - q) * 0.1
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

def outline(px, last, rest):
    """Mép tóc: theo đúng hình cũ tới hàng last rồi lượn tiếp qua các điểm rest"""
    old = [(y, 449 - np.where(px[y, :, 3] > 128)[0].min() - 1) for y in range(244, last + 1, 4)]
    pts = old + rest; ys = np.arange(244, rest[-1][0] + 1)
    w = np.interp(ys, *zip(*pts)); pad = np.pad(w, 14, mode='edge')
    w = np.convolve(pad, np.ones(29) / 29, 'valid')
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

def boy():
    h = Head('boy', 'boy.webp', 449, 406, 140); im = h.base; px = np.asarray(im).astype(int)
    yy, xx = np.mgrid[0:im.height, 0:im.width]
    band = 236 + 50 * ((xx - 449) / 145) ** 2
    cloth = (yy < 312) & (((px[..., 0] - px[..., 1] > 62) & (px[..., 0] > 95)) | ((px[..., 2] < 125) & (px[..., 0] > 170)))
    hat = Image.fromarray((cloth * 255).astype('uint8')).filter(ImageFilter.MaxFilter(9)).filter(ImageFilter.MinFilter(9)).filter(ImageFilter.GaussianBlur(0.7))
    head = ImageChops.lighter(ellipse(im.size, 449, 400, 188, 163), ImageChops.lighter(ellipse(im.size, 268, 392, 42, 48), ellipse(im.size, 630, 392, 42, 48)))
    skin = (yy > 245) & ~cloth & (px[..., 0] > 150) & (px[..., 1] > 110)
    low = ImageChops.lighter(Image.fromarray(((yy > 318) * 255).astype('uint8')), Image.fromarray((skin * 255).astype('uint8')).filter(ImageFilter.MaxFilter(5)))
    cap = Image.new('RGBA', im.size); cap.paste(im, (0, 0), hat)
    rub_out(im, ImageChops.multiply(head, low)); h.base = collar(im, (214, 68, 66))
    # Tóc ngắn: phồng ở thái dương rồi ôm dần vào quai hàm
    im = h.base; rub_out(im, Image.fromarray(((yy > 312) & (yy < 500) & (abs(xx - 449) > 90) & (px[..., 0] < 150)).astype('uint8') * 255))
    edge = outline(px, 312, [(345, 194), (385, 187), (420, 173), (455, 148), (480, 121), (490, 108)])
    hair(h, edge, lambda dx: 232 + 50 * (dx / 145) ** 2, (150, 70, 62), 490)
    ring = h.layer()
    h.save(ring, keep=ImageChops.invert(hat))

def girl():
    h = Head('girl', 'girl.webp', 449, 412, 140); im = h.base
    yy, xx = np.mgrid[0:im.height, 0:im.width]
    top = Image.fromarray(((yy < 262) * 255).astype('uint8')).filter(ImageFilter.GaussianBlur(3))
    flowers = Image.new('L', im.size, 0)
    px = np.asarray(im).astype(int); pink = (px[..., 0] > 140) & ((px[..., 2] >= px[..., 1] - 4) | (px[..., 2] < 125))
    for x, y, r in ((299, 266, 40), (326, 302, 25), (599, 266, 40), (572, 302, 25)): flowers = ImageChops.lighter(flowers, ellipse(im.size, x, y, r, r))
    flowers = ImageChops.multiply(flowers, Image.fromarray((pink * 255).astype('uint8')).filter(ImageFilter.MaxFilter(5)).filter(ImageFilter.MinFilter(7)).filter(ImageFilter.GaussianBlur(0.7)))
    pins = Image.new('RGBA', im.size); pins.paste(im, (0, 0), flowers)
    head = ImageChops.lighter(ellipse(im.size, 449, 400, 188, 163), ImageChops.lighter(ellipse(im.size, 268, 392, 42, 48), ellipse(im.size, 630, 392, 42, 48)))
    rub_out(im, ImageChops.multiply(head, Image.fromarray(((yy > 300) * 255).astype('uint8')))); h.base = collar(im, (240, 190, 74))
    rub_out(h.base, Image.fromarray(((yy > 330) & (yy < 520) & (abs(xx - 449) > 130) & (px[..., 0] < 130)).astype('uint8') * 255))
    edge = outline(px, 330, [(380, 205), (430, 203), (470, 194), (505, 176), (528, 152)])
    hair(h, edge, lambda dx: 246 + 14 * (dx / 150) ** 2, (150, 66, 78), 528, 3200)
    h.save(h.layer(), keep=ImageChops.invert(top), front=pins)

def plush():
    h = Head('plush', 'plush.webp', 449, 400, 134); im = h.base
    yy, xx = np.mgrid[0:im.height, 0:im.width]
    hat = Image.fromarray(((yy < 232 + 46 * ((xx - 449) / 150) ** 2) * 255).astype('uint8')).filter(ImageFilter.GaussianBlur(0.7))
    tone = lambda x, y, a: mix((255, 249, 238), (222, 176, 154), light(x, y, h) ** 1.5)
    h.fur(56, tone)
    h.save(h.layer(), keep=ImageChops.invert(hat), shadow=(92, 52, 38), depth=0.5)

def lion():
    h = Head('lion', 'lion.webp', 446, 438, 120); im = h.base; src = im.copy()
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
    for cx, to in ((329, 306), (568, 588)):
        r = 90; eye = src.crop((cx - r, 359 - r, cx + r, 359 + r)); eye.putalpha(ellipse(eye.size, r, r, 87, 87, 0.8))
        q = 62; eye = eye.resize((q * 2, q * 2), Image.LANCZOS)
        sh = Image.new('RGBA', im.size, (70, 5, 10, 0)); sh.putalpha(ellipse(im.size, to, 360, q - 2, q - 2, 6).point(lambda v: int(v * 0.4)))
        im.alpha_composite(sh); im.alpha_composite(eye, (to - q, 354 - q))
    tone = lambda x, y, a: mix((255, 253, 248), (205, 190, 182), light(x, y, h) ** 1.4)
    h.fur(5, tone, inner=(7, 14), n=580, layers=6, size=(11, 19))
    h.save(h.layer(), shadow=(70, 10, 12), depth=0.5, drop=0.45)

def wgoat():
    h = Head('wgoat', 'wgoat2.webp', 538, 322, 141); im = h.base; goat = im.copy()
    # Xoá mõm: lấy lông lưng bên cạnh đắp sang
    patch = goat.crop((250, 420, 440, 590)); soft = Image.new('L', patch.size, 0)
    ImageDraw.Draw(soft).rounded_rectangle((16, 14, 172, 150), 40, fill=255); soft = soft.filter(ImageFilter.GaussianBlur(9))
    im.paste(patch, (376, 414), ImageChops.multiply(soft, patch.getchannel('A')))
    rgb = np.asarray(goat.convert('RGB').filter(ImageFilter.GaussianBlur(16))).astype(float)
    def tone(x, y, a):
        c = rgb[int(h.cy + math.sin(a) * h.ry * 0.8), int(h.cx + math.cos(a) * h.rx * 0.86)].mean()
        g = max(c, 170) * 0.5 + 236 * 0.5
        return np.array([1.0, 0.98, 0.94]) * g * (1.13 - 0.3 * light(x, y, h, 170))
    h.fur(20, tone, inner=(9, 20), n=620, layers=9, size=(18, 36))
    h.save(h.layer(), shadow=(66, 52, 42), depth=0.5, drop=0.3)

for f in (boy, girl, plush, lion, wgoat):
    if len(sys.argv) < 2 or f.__name__ in sys.argv[1:]: f()
mask = Image.new('RGBA', (S, S), (0, 0, 0, 0)); mask.putalpha(ellipse((S, S), S / 2, S / 2, RX * S + 2, RY * S + 2, 1.2))
mask.save(DIR + 'face_hole.webp', lossless=True)
