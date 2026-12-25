import type { Photo } from './facePhoto'

export type Oval = { x: number; y: number; rx: number; ry: number }
const SIDE = 120
const TALL = 1.3

/**
 * Đoán chỗ khuôn mặt bằng cách dò màu da, chạy ngay trong máy, không dùng AI.
 * Tìm hình bầu dục mà bên trong nhiều màu da, còn vành ngoài (trừ phía cổ) thì ít. Không chắc thì trả về null
 */
export function findFace(p: Photo): Oval | null {
  const k = SIDE / Math.max(p.w, p.h)
  const [w, h] = [Math.max(1, Math.round(p.w * k)), Math.max(1, Math.round(p.h * k))]
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const c = canvas.getContext('2d', { willReadFrequently: true })!
  c.drawImage(p.img, 0, 0, w, h)
  const { data } = c.getImageData(0, 0, w, h)

  const skin = new Float32Array(w * h)
  const bright = new Float32Array(w * h)
  for (let i = 0; i < skin.length; i++) {
    const [r, g, b] = [data[i * 4], data[i * 4 + 1], data[i * 4 + 2]]
    bright[i] = 0.3 * r + 0.59 * g + 0.11 * b
    const cb = 128 - 0.169 * r - 0.331 * g + 0.5 * b
    const cr = 128 + 0.5 * r - 0.419 * g - 0.081 * b
    // Da người dù sáng hay tối đều tụ quanh một vùng màu, chỉ khác độ sáng
    const far = Math.hypot((cr - 151) / 15, (cb - 107) / 17)
    skin[i] = r < 45 ? 0 : Math.max(0, Math.min(1, 1.9 - far))
  }

  const inside: [number, number][] = []
  const around: [number, number][] = []
  for (let y = -0.9; y <= 0.95; y += 0.18) for (let x = -0.9; x <= 0.95; x += 0.18) if (x * x + y * y < 0.92) inside.push([x, y])
  for (let a = 0; a < 48; a++) {
    const t = (a / 48) * 2 * Math.PI
    // Dưới cằm là cổ, cũng màu da nên bỏ qua
    if (Math.sin(t) > 0.62) continue
    for (const far of [1.14, 1.3]) around.push([Math.cos(t) * far, Math.sin(t) * far])
  }
  const mean = (list: [number, number][], x: number, y: number, rx: number) => {
    let sum = 0
    for (const [dx, dy] of list) {
      const [px, py] = [Math.round(x + dx * rx), Math.round(y + dy * rx * TALL)]
      // Ngoài mép ảnh thì không biết là gì, tính lưng chừng
      sum += px >= 0 && py >= 0 && px < w && py < h ? skin[py * w + px] : 0.5
    }
    return sum / list.length
  }

  /** Mặt có mắt, miệng, bóng mũi nên sáng tối không đều. Tường hay bàn gỗ thì phẳng lì */
  const relief = (x: number, y: number, rx: number) => {
    let [n, sum, square] = [0, 0, 0]
    for (const [dx, dy] of inside) {
      const [px, py] = [Math.round(x + dx * rx * 0.85), Math.round(y + dy * rx * TALL * 0.85)]
      if (px < 0 || py < 0 || px >= w || py >= h) continue
      const v = bright[py * w + px]
      n++
      sum += v
      square += v * v
    }
    return n ? Math.sqrt(Math.max(0, square / n - (sum / n) ** 2)) / (sum / n + 20) : 0
  }

  let best = { score: 0, x: 0, y: 0, rx: 0 }
  const look = (x: number, y: number, rx: number) => {
    const own = mean(inside, x, y, rx)
    if (own < 0.45) return
    const uneven = relief(x, y, rx)
    if (uneven < 0.07) return
    // Mặt to và ở giữa phía trên thì đáng tin hơn là bàn tay hay mảng tường
    const score = own - 0.85 * mean(around, x, y, rx) + 0.22 * Math.min(1, rx / (w * 0.25)) + 0.3 * Math.min(0.5, uneven) - 0.16 * Math.abs(x / w - 0.5) - 0.1 * Math.abs(y / h - 0.42)
    if (score > best.score) best = { score, x, y, rx }
  }
  const top = Math.min(w * 0.56, (h * 0.56) / TALL)
  for (let rx = 5; rx <= top; rx *= 1.14) {
    const step = Math.max(1.5, rx * 0.16)
    for (let y = rx * 0.7; y < h - rx * 0.5; y += step) for (let x = rx * 0.6; x < w - rx * 0.6; x += step) look(x, y, rx)
  }
  if (best.score < 0.6) return null
  // Dò lại thật kỹ quanh chỗ vừa tìm
  const { x, y, rx } = best
  for (let s = 0.88; s <= 1.13; s += 0.04) for (let dy = -3; dy <= 3; dy++) for (let dx = -3; dx <= 3; dx++) look(x + dx * rx * 0.05, y + dy * rx * 0.05, rx * s)
  const f = tighten(best)
  return { x: f.x / k, y: f.y / k, rx: f.rx / k, ry: (f.rx * TALL) / k }

  /** Tóc nâu, cổ hở dễ làm hình bầu dục trùm cả đầu. Khi đó đo lại hai má, rồi từ hàng lông mày và mắt tính ra cằm */
  function tighten(loose: { x: number; y: number; rx: number }) {
    const { x, y, rx } = loose
    const ry = rx * TALL
    const at = (map: Float32Array, px: number, py: number) => map[Math.max(0, Math.min(h - 1, Math.round(py))) * w + Math.max(0, Math.min(w - 1, Math.round(px)))]
    const brow = inside.filter(([, dy]) => dy < -0.4)
    if (brow.filter(([dx, dy]) => at(skin, x + dx * rx, y + dy * ry) > 0.7).length > brow.length * 0.72) return loose
    /** Từ giữa mặt đi sang một bên tới khi hết da, bỏ qua chỗ đứt ngắn như mắt, gọng kính */
    const cheek = (py: number, dir: number) => {
      let last = 0
      for (let n = 0, gap = 0; n <= rx * 1.1 && gap <= rx * 0.2 + 1; n++) {
        if (at(skin, x + dir * n, py) > 0.7) [last, gap] = [n, 0]
        else gap++
      }
      return x + dir * last
    }
    const middle = (list: number[]) => list.sort((a, b) => a - b)[list.length >> 1]
    const [lefts, rights]: number[][] = [[], []]
    for (let py = y - ry * 0.35; py <= y + ry * 0.4; py++) {
      lefts.push(cheek(py, -1))
      rights.push(cheek(py, 1))
    }
    const [left, right] = [middle(lefts), middle(rights)]
    const [mid, half] = [(left + right) / 2, (right - left) / 2]
    if (half < rx * 0.78 || half > rx * 1.05) return loose

    // Mỗi hàng: bao nhiêu phần là da, và tối hơn da xung quanh bao nhiêu
    const across = Array.from({ length: 21 }, (_, i) => mid + (i / 10 - 1) * half * 0.72)
    const rows = Array.from({ length: Math.ceil(ry * 2) }, (_, i) => {
      const py = y - ry + i
      const tones = across.map((px) => at(bright, px, py))
      return { py, own: across.filter((px) => at(skin, px, py) > 0.6).length / across.length, tones }
    })
    const first = rows.findIndex((r) => r.own > 0.7)
    if (first < 0) return loose
    const tone = middle(rows.slice(first).flatMap((r) => r.tones))
    let [sum, weight] = [0, 0]
    for (const r of rows.slice(first + 1)) {
      if (r.py > y + ry * 0.12) break
      const dark = r.tones.filter((t) => t < tone * 0.72).length / r.tones.length
      sum += r.py * dark * dark
      weight += dark * dark
    }
    if (weight < 0.02) return loose
    let chin = sum / weight + half * 1.6
    // Da hết sớm hơn thì cằm ở ngay đó
    const end = rows.find((r) => r.py > sum / weight + half * 0.9 && r.own < 0.35)
    if (end) chin = Math.min(chin, end.py)
    const wide = half * 1.04
    return { x: mid, y: chin - wide * TALL, rx: wide }
  }
}
