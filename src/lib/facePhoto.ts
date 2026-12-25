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

/** Giữ cho ảnh luôn phủ kín khung, không bao giờ hở góc */
export function fit(p: Photo, v: View): View {
  const next = { ...v, zoom: Math.max(1, Math.min(MAX_ZOOM, v.zoom)), tilt: Math.max(-MAX_TILT, Math.min(MAX_TILT, v.tilt)) }
  const { w, h } = sizeIn(p, next)
  const a = rad(angleOf(next))
  const [cos, sin] = [Math.cos(a), Math.sin(a)]
  const half = spread(next) / 2
  const hold = (n: number, room: number) => Math.max(-room, Math.min(room, n))
  const dx = hold(next.x * cos + next.y * sin, Math.max(0, w / 2 - half))
  const dy = hold(next.y * cos - next.x * sin, Math.max(0, h / 2 - half))
  return { ...next, x: dx * cos - dy * sin, y: dx * sin + dy * cos }
}

/** Cắt ra ảnh vuông nhỏ để cất vào thiệp */
export function cutFace(p: Photo, view: View): string {
  const v = fit(p, view)
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = OUT
  const c = canvas.getContext('2d')!
  c.imageSmoothingQuality = 'high'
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
