import { FACE_HOLE } from '../card/data'
import { findFace } from './findFace'

/** Ảnh gốc khách chọn, chỉ nằm trong máy khách */
export type Photo = { src: string; img: HTMLImageElement; w: number; h: number }
/** Cách đặt ảnh trong khung vuông. x, y tính theo cạnh khung; zoom 1 là vừa phủ kín khung */
export type View = { x: number; y: number; zoom: number; tilt: number; quarter: number; flip: boolean; light: number }

export const START: View = { x: 0, y: 0, zoom: 1.25, tilt: 0, quarter: 0, flip: false, light: 0 }
export const MAX_ZOOM = 6
export const MAX_TILT = 45
/** Ảnh nằm trong thiệp nên phải nhỏ, server cũng chặn thiệp quá nặng */
export const MAX_FACE = 36_000
const OUT = 384

const load = (src: string) =>
  new Promise<HTMLImageElement>((ok, fail) => {
    const img = new Image()
    img.onload = () => (img.naturalWidth ? ok(img) : fail(new Error('empty')))
    img.onerror = fail
    img.src = src
  })

const toPhoto = (img: HTMLImageElement): Photo => ({ src: img.src, img, w: img.naturalWidth, h: img.naturalHeight })
export const photoFromSrc = async (src: string) => toPhoto(await load(src))

/** Thu nhỏ ảnh chụp cho nhẹ máy. Vẽ lại qua canvas cũng xoá luôn vị trí chụp ghi kèm trong ảnh */
export async function photoFromFile(file: File): Promise<Photo> {
  const url = URL.createObjectURL(file)
  try {
    const img = await load(url)
    const k = Math.min(1, 1500 / Math.max(img.naturalWidth, img.naturalHeight))
    const canvas = document.createElement('canvas')
    canvas.width = Math.max(1, Math.round(img.naturalWidth * k))
    canvas.height = Math.max(1, Math.round(img.naturalHeight * k))
    const c = canvas.getContext('2d')!
    // Ảnh trong suốt thì lót trắng, không thì JPEG ra nền đen
    c.fillStyle = '#fff'
    c.fillRect(0, 0, canvas.width, canvas.height)
    c.drawImage(img, 0, 0, canvas.width, canvas.height)
    return photoFromSrc(canvas.toDataURL('image/jpeg', 0.92))
  } finally {
    URL.revokeObjectURL(url)
  }
}

const rad = (deg: number) => (deg * Math.PI) / 180
export const angleOf = (v: View) => v.quarter * 90 + v.tilt
const spread = (v: View) => Math.abs(Math.cos(rad(angleOf(v)))) + Math.abs(Math.sin(rad(angleOf(v))))

/** Bề rộng, bề cao của ảnh tính theo cạnh khung */
export function sizeIn(p: Photo, v: View) {
  const k = (spread(v) * v.zoom) / Math.min(p.w, p.h)
  return { w: p.w * k, h: p.h * k }
}

/** Nửa bề ngang, nửa bề dọc (theo chiều của ảnh) mà ảnh phải phủ kín: cả ô vuông, hoặc chỉ lỗ mặt */
const reach = (v: View, whole: boolean) => {
  const [cos, sin] = [Math.cos(rad(angleOf(v))), Math.sin(rad(angleOf(v)))]
  const { rx, ry } = FACE_HOLE
  return whole ? [spread(v) / 2, spread(v) / 2] : [Math.hypot(rx * cos, ry * sin) + 0.01, Math.hypot(rx * sin, ry * cos) + 0.01]
}
export function minZoom(p: Photo, v: View, whole: boolean) {
  const { w, h } = sizeIn(p, { ...v, zoom: 1 })
  const [x, y] = reach(v, whole)
  return Math.max((2 * x) / w, (2 * y) / h)
}

/** Giữ cho ảnh luôn phủ kín khuôn, không bao giờ hở mép */
export function fit(p: Photo, v: View, whole: boolean): View {
  const level = { ...v, tilt: Math.max(-MAX_TILT, Math.min(MAX_TILT, v.tilt)) }
  const next = { ...level, zoom: Math.max(minZoom(p, level, whole), Math.min(MAX_ZOOM, v.zoom)) }
  const { w, h } = sizeIn(p, next)
  const a = rad(angleOf(next))
  const [cos, sin] = [Math.cos(a), Math.sin(a)]
  const [rx, ry] = reach(next, whole)
  const hold = (n: number, room: number) => Math.max(-room, Math.min(room, n))
  const dx = hold(next.x * cos + next.y * sin, Math.max(0, w / 2 - rx))
  const dy = hold(next.y * cos - next.x * sin, Math.max(0, h / 2 - ry))
  return { ...next, x: dx * cos - dy * sin, y: dx * sin + dy * cos }
}

/** Đặt sẵn mặt vừa khuôn. Không thấy mặt thì để ảnh ở giữa cho khách tự kéo */
export function autoFit(p: Photo, whole: boolean): View {
  const face = findFace(p)
  if (!face) return fit(p, START, whole)
  // Hai má chạm mép khuôn, cằm sát đáy, phần trán dư thì chui vào dưới mũ
  const k = (FACE_HOLE.rx * 1.05) / face.rx
  const chin = FACE_HOLE.ry * 0.98 - face.ry * k
  return fit(p, { ...START, zoom: k * Math.min(p.w, p.h), x: (p.w / 2 - face.x) * k, y: (p.h / 2 - face.y) * k + chin }, whole)
}

/** Cắt ra ảnh vuông nhỏ để cất vào thiệp */
export function cutFace(p: Photo, view: View, whole: boolean): string {
  const v = fit(p, view, whole)
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = OUT
  const c = canvas.getContext('2d')!
  c.imageSmoothingQuality = 'high'
  // Góc ô vuông có thể hở vì chỉ cần phủ kín lỗ mặt, lót chính ảnh đó phóng to cho khỏi trống
  const k = Math.max(OUT / p.w, OUT / p.h)
  c.drawImage(p.img, (OUT - p.w * k) / 2, (OUT - p.h * k) / 2, p.w * k, p.h * k)
  const { w, h } = sizeIn(p, v)
  c.translate((0.5 + v.x) * OUT, (0.5 + v.y) * OUT)
  c.rotate(rad(angleOf(v)))
  c.scale(v.flip ? -1 : 1, 1)
  c.drawImage(p.img, (-w / 2) * OUT, (-h / 2) * OUT, w * OUT, h * OUT)
  if (v.light) {
    c.setTransform(1, 0, 0, 1, 0, 0)
    c.globalCompositeOperation = 'soft-light'
    c.globalAlpha = Math.abs(v.light)
    c.fillStyle = v.light > 0 ? '#fff' : '#000'
    c.fillRect(0, 0, OUT, OUT)
  }
  let src = ''
  for (let q = 0.88; q > 0.2; q -= 0.06) {
    src = canvas.toDataURL('image/jpeg', q)
    if (src.length <= MAX_FACE) return src
  }
  return src
}
