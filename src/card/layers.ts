import { STICKERS, textSize, type Card, type Sticker } from './data'

/** Nửa bề ngang, bề dọc phần nhìn thấy của hình, đã tính góc xoay */
function reach(s: Sticker) {
  let hx: number
  let hy: number
  if (s.kind === 'text') {
    const em = textSize(s.w)
    const lines = (s.text || 'Chữ của bạn').split('\n').flatMap((l) => Array.from({ length: Math.max(1, Math.ceil(l.length / 19)) }, () => Math.min(l.length, 19)))
    hx = Math.max(...lines) * em * 0.29
    hy = lines.length * em * 0.61
  } else {
    const { ratio, trim: [l, t, r, b] } = STICKERS[s.kind]
    hx = ((r - l) * s.w) / 2
    hy = ((b - t) * s.w * ratio) / 2
  }
  const a = (s.r * Math.PI) / 180
  const cos = Math.abs(Math.cos(a))
  const sin = Math.abs(Math.sin(a))
  return { x: hx * cos + hy * sin, y: hx * sin + hy * cos }
}
function touching(a: Sticker, b: Sticker) {
  const p = reach(a)
  const q = reach(b)
  return Math.abs(a.x - b.x) < p.x + q.x && Math.abs(a.y - b.y) < p.y + q.y
}

/**
 * Đưa hình lên hoặc xuống một lớp. Nhảy thẳng qua hình đang đè lên nhau để mỗi lần bấm đều thấy khác.
 * Nhân vật cũng tính là một lớp, nên hình có thể nằm sau lưng nhân vật. Trả về null khi hết chỗ đi.
 */
export function moveLayer(card: Card, id: number, up: boolean): Card | null {
  const me = card.stickers.find((s) => s.id === id)
  if (!me) return null
  const hasMiddle = !!card.character || card.template !== 'T0'
  const order: (Sticker | 'middle')[] = [...card.stickers.filter((s) => s.back), ...(hasMiddle ? ['middle' as const] : []), ...card.stickers.filter((s) => !s.back)]
  const from = order.indexOf(me)
  let to = -1
  for (let i = from + (up ? 1 : -1); i >= 0 && i < order.length; i += up ? 1 : -1) {
    const it = order[i]
    if (it === 'middle' || touching(me, it)) {
      to = i
      break
    }
  }
  if (to < 0) return null
  order.splice(from, 1)
  order.splice(to, 0, me)
  const middle = order.indexOf('middle')
  return { ...card, stickers: order.flatMap((s, i) => (s === 'middle' ? [] : [{ ...s, back: i < middle }])) }
}
