"""Làm dê trắng mập hơn: giữ nguyên đầu, nới dần thân và chân ra hai bên.
Chạy: python scripts/de-map.py rồi python scripts/khuon-de.py (cần Pillow, numpy)"""
import numpy as np
from PIL import Image

FAT, CX = 1.30, 470          # nới bao nhiêu, quanh trục nào
TOP, FULL = 470, 760         # bắt đầu nới từ cổ, nới hết cỡ ở ngực
src = Image.open('anh-goc/wgoat.webp').convert('RGBA')
a = np.asarray(src).astype(float)
a[..., :3] *= a[..., 3:] / 255      # nhân sẵn độ trong để mép không bị viền
h, w = a.shape[:2]
out = np.zeros_like(a)
xs = np.arange(w)
for y in range(h):
    t = min(1, max(0, (y - TOP) / (FULL - TOP)))
    k = 1 + (FAT - 1) * t * t * (3 - 2 * t)
    x = CX + (xs - CX) / k
    for c in range(4):
        out[y, :, c] = np.interp(x, xs, a[y, :, c], left=0, right=0)
alpha = out[..., 3:]
out[..., :3] = np.where(alpha > 0, out[..., :3] * 255 / np.maximum(alpha, 1e-6), 0)
Image.fromarray(np.clip(out + 0.5, 0, 255).astype('uint8')).save('public/img/wgoat2.webp', quality=88, method=6)
