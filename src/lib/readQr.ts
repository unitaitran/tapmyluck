import { isPaymentQr } from './payment'

export type ReadResult = { ok: true; text: string } | { ok: false; reason: 'not-image' | 'not-found' | 'not-payment' }

async function loadImage(file: File): Promise<HTMLImageElement> {
  const url = URL.createObjectURL(file)
  try {
    const img = new Image()
    await new Promise((ok, fail) => {
      img.onload = ok
      img.onerror = fail
      img.src = url
    })
    return img
  } finally {
    URL.revokeObjectURL(url)
  }
}

/** Đọc ngay trên máy khách, ảnh không gửi đi đâu */
export async function readQr(file: File): Promise<ReadResult> {
  const [{ default: jsQR }, img] = await Promise.all([import('jsqr'), loadImage(file).catch(() => null)])
  if (!img || !img.naturalWidth) return { ok: false, reason: 'not-image' }

  const W = img.naturalWidth
  const H = img.naturalHeight
  const canvas = document.createElement('canvas')
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!
  let found = false

  // Thử cả ảnh ở vài cỡ, rồi tới từng vùng, vì ảnh có thể chứa mã nhỏ hoặc nhiều mã
  const full = [0, 0, W, H]
  const tries: [number[], number][] = [[full, 1000], [full, 600], [full, 1600]]
  for (const y of [0.25, 0, 0.5]) tries.push([[0, H * y, W, H / 2], 1000])
  for (const [x, y] of [[0.2, 0.2], [0, 0], [0.4, 0], [0, 0.4], [0.4, 0.4]]) tries.push([[W * x, H * y, W * 0.6, H * 0.6], 1000])

  for (const [[sx, sy, sw, sh], side] of tries) {
    const k = Math.min(2, side / Math.max(sw, sh))
    canvas.width = Math.max(1, Math.round(sw * k))
    canvas.height = Math.max(1, Math.round(sh * k))
    ctx.fillStyle = '#fff'
    ctx.fillRect(0, 0, canvas.width, canvas.height)
    ctx.drawImage(img, sx, sy, sw, sh, 0, 0, canvas.width, canvas.height)
    const { data } = ctx.getImageData(0, 0, canvas.width, canvas.height)
    const text = jsQR(data, canvas.width, canvas.height)?.data.trim()
    if (text && isPaymentQr(text)) return { ok: true, text }
    if (text) found = true
    // Nhường cho giao diện vẽ tiếp giữa các lần thử
    await new Promise((r) => setTimeout(r))
  }
  return { ok: false, reason: found ? 'not-payment' : 'not-found' }
}
