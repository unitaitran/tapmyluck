import { GIFEncoder, nearestColorIndex, quantize } from 'gifenc'
import { CARD_H as H, CARD_W as W, type Card } from '../card/data'
import { preparePainter } from './paintCard'

const FRAMES = 24
const SECONDS = 3
const CLEAR = 255
/** Chấm xen theo ô cố định: màu chuyển không bị vệt, chỗ đứng yên vẫn y hệt giữa các khung nên tệp nhẹ */
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5]
/** Hình bay nhỏ quá nên bộ chọn màu hay bỏ sót, thêm sẵn cho khỏi xỉn */
const EXTRA = [[255, 215, 116], [255, 158, 203], [240, 86, 127], [243, 199, 102], [196, 22, 31], [142, 15, 22], [255, 255, 255]]
const pause = () => new Promise((ok) => setTimeout(ok))

/** Ảnh động của đúng thiệp khách thiết kế, vẽ ngay trên máy khách. onStep báo xong được mấy phần */
export async function makeGif(card: Card, link: string, onStep: (part: number) => void, stop: AbortSignal): Promise<Blob> {
  const { paint } = await preparePainter(card, link, 1.5)
  const canvas = document.createElement('canvas')
  canvas.width = W
  canvas.height = H
  const c = canvas.getContext('2d', { willReadFrequently: true })!
  c.imageSmoothingQuality = 'high'
  const shoot = (j: number) => {
    paint(c, j / FRAMES)
    return c.getImageData(0, 0, W, H).data
  }

  // Chọn bảng màu chung từ bốn khung cách đều
  const sample = new Uint8ClampedArray(Math.ceil((W * H) / 7) * 4 * 4)
  let n = 0
  for (let j = 0; j < 4; j++) {
    const px = shoot((j * FRAMES) / 4)
    for (let i = j; i < W * H; i += 7) for (let k = 0; k < 4; k++) sample[n++] = px[i * 4 + k]
    await pause()
  }
  const colors = [...quantize(sample.subarray(0, n), CLEAR - EXTRA.length, { format: 'rgb565' }), ...EXTRA]
  const usable = colors.slice()
  while (colors.length < 256) colors.push([0, 0, 0])
  const known = new Int16Array(65536).fill(-1)

  const gif = GIFEncoder()
  const shown = new Uint8Array(W * H)
  const before = new Uint8ClampedArray(W * H * 4)
  const clamp = (v: number) => (v < 0 ? 0 : v > 255 ? 255 : v)
  for (let j = 0; j < FRAMES; j++) {
    if (stop.aborted) throw new Error('stop')
    const px = shoot(j)
    const out = new Uint8Array(W * H)
    for (let i = 0, o = 0; i < out.length; i++, o += 4) {
      const [r, g, b] = [px[o], px[o + 1], px[o + 2]]
      // Chỗ gần như không đổi thì giữ điểm cũ
      if (j && Math.abs(r - before[o]) + Math.abs(g - before[o + 1]) + Math.abs(b - before[o + 2]) < 12) { out[i] = CLEAR; continue }
      const d = (BAYER[(((i / W) | 0) % 4) * 4 + ((i % W) % 4)] / 15 - 0.5) * 9
      const [r2, g2, b2] = [clamp(r + d), clamp(g + d), clamp(b + d)]
      const key = ((r2 >> 3) << 11) | ((g2 >> 2) << 5) | (b2 >> 3)
      let at = known[key]
      if (at < 0) at = known[key] = nearestColorIndex(usable, [r2, g2, b2])
      before[o] = r
      before[o + 1] = g
      before[o + 2] = b
      out[i] = j && shown[i] === at ? CLEAR : at
      shown[i] = at
    }
    // GIF tính giờ theo 1/100 giây
    const time = (k: number) => Math.round((k * SECONDS * 100) / FRAMES)
    gif.writeFrame(out, W, H, { palette: j ? undefined : colors, transparent: j > 0, transparentIndex: CLEAR, delay: (time(j + 1) - time(j)) * 10, dispose: 1, repeat: 0 })
    onStep((j + 1) / FRAMES)
    await pause()
  }
  gif.finish()
  return new Blob([gif.bytes() as BlobPart], { type: 'image/gif' })
}
