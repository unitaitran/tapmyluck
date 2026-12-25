import { useRef, useState, type PointerEvent } from 'react'
import { CARD_H, CARD_W, MAX_STICKER_W, MIN_STICKER_W, type Sticker } from './data'

type Pt = { x: number; y: number }
type Gesture =
  | { type: 'drag'; id: number; from: Pt; start: Sticker }
  | { type: 'corner'; id: number; from: Pt; start: Sticker; geo: number[]; sx: number; sy: number }
  | { type: 'pinch'; id: number; mid: Pt; dist: number; angle: number; start: Sticker }

export const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v))
const mid = (a: Pt, b: Pt) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 })
const dist = (a: Pt, b: Pt) => Math.hypot(b.x - a.x, b.y - a.y)
const angle = (a: Pt, b: Pt) => (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI

const turn = (x: number, y: number, deg: number): Pt => {
  const a = (deg * Math.PI) / 180
  return { x: x * Math.cos(a) - y * Math.sin(a), y: x * Math.sin(a) + y * Math.cos(a) }
}

/** Kéo một góc thì góc đối diện đứng yên, hình giữ nguyên tỉ lệ */
function resize(g: Extract<Gesture, { type: 'corner' }>, p: Pt): Partial<Sticker> {
  const { start: s, geo: [ox, oy, hx, hy], sx, sy } = g
  const still = turn((ox - sx * hx) * s.w, (oy - sy * hy) * s.w, s.r)
  const grabbed = turn((ox + sx * hx) * s.w, (oy + sy * hy) * s.w, s.r)
  // Đường chéo từ góc đứng yên tới ngón tay, đưa về hướng chưa xoay
  const d = turn(grabbed.x - still.x + p.x - g.from.x, grabbed.y - still.y + p.y - g.from.y, -s.r)
  const dx = 2 * sx * hx
  const dy = 2 * sy * hy
  const w = clamp((d.x * dx + d.y * dy) / (dx * dx + dy * dy), MIN_STICKER_W, MAX_STICKER_W)
  const next = turn((ox - sx * hx) * w, (oy - sy * hy) * w, s.r)
  return { w, x: clamp(s.x + still.x - next.x, 0, CARD_W), y: clamp(s.y + still.y - next.y, 0, CARD_H) }
}

type Args = {
  stickers: Sticker[]
  selected: number | null
  onSelect: (id: number | null) => void
  onChange: (id: number, patch: Partial<Sticker>) => void
}

/** Một ngón để kéo, hai ngón để phóng và xoay sticker đang chọn */
export function useStickerGestures({ stickers, selected, onSelect, onChange }: Args) {
  const pointers = useRef(new Map<number, Pt>())
  const gesture = useRef<Gesture | null>(null)
  /** Chạm vào chỗ trống: chỉ bỏ chọn khi nhấc tay mà không dùng ngón thứ hai */
  const emptyTap = useRef(false)
  const [busy, setBusy] = useState<Gesture['type'] | null>(null)

  // Đổi từ điểm trên màn hình sang toạ độ thiệp
  const toCard = (e: PointerEvent<HTMLElement>): Pt => {
    const r = e.currentTarget.getBoundingClientRect()
    return { x: ((e.clientX - r.left) * CARD_W) / r.width, y: ((e.clientY - r.top) * CARD_H) / r.height }
  }

  const onPointerDown = (e: PointerEvent<HTMLElement>) => {
    if (e.button !== 0 || pointers.current.size >= 2) return
    const p = toCard(e)
    e.currentTarget.setPointerCapture(e.pointerId)
    pointers.current.set(e.pointerId, p)

    if (pointers.current.size === 2) {
      emptyTap.current = false
      const id = gesture.current?.id ?? selected
      const start = stickers.find((s) => s.id === id)
      if (!start) return
      const [a, b] = [...pointers.current.values()]
      gesture.current = { type: 'pinch', id: start.id, mid: mid(a, b), dist: Math.max(1, dist(a, b)), angle: angle(a, b), start }
      setBusy('pinch')
      return
    }

    const corner = (e.target as Element).closest<HTMLElement>('[data-corner]')
    const chosen = corner && stickers.find((s) => s.id === selected)
    if (chosen) {
      const [sx, sy] = corner.dataset.corner!.split(',').map(Number)
      const geo = (corner.parentElement!.dataset.geo ?? '').split(',').map(Number)
      gesture.current = { type: 'corner', id: chosen.id, from: p, start: chosen, geo, sx, sy }
      setBusy('corner')
      return
    }

    const hit = (e.target as Element).closest<HTMLElement>('[data-sticker]')
    const start = hit && stickers.find((s) => s.id === Number(hit.dataset.sticker))
    if (start) {
      onSelect(start.id)
      gesture.current = { type: 'drag', id: start.id, from: p, start }
    } else {
      emptyTap.current = true
    }
  }

  const onPointerMove = (e: PointerEvent<HTMLElement>) => {
    if (!pointers.current.has(e.pointerId)) return
    const p = toCard(e)
    pointers.current.set(e.pointerId, p)
    const g = gesture.current
    if (!g) return

    if (g.type === 'drag') {
      if (!busy && dist(p, g.from) < 4) return
      if (!busy) setBusy('drag')
      onChange(g.id, {
        x: clamp(g.start.x + p.x - g.from.x, 0, CARD_W),
        y: clamp(g.start.y + p.y - g.from.y, 0, CARD_H),
      })
    } else if (g.type === 'corner') {
      onChange(g.id, resize(g, p))
    } else {
      const [a, b] = [...pointers.current.values()]
      const m = mid(a, b)
      onChange(g.id, {
        w: clamp((g.start.w * dist(a, b)) / g.dist, MIN_STICKER_W, MAX_STICKER_W),
        r: (g.start.r + angle(a, b) - g.angle) % 360,
        x: clamp(g.start.x + m.x - g.mid.x, 0, CARD_W),
        y: clamp(g.start.y + m.y - g.mid.y, 0, CARD_H),
      })
    }
  }

  const onPointerEnd = (e: PointerEvent<HTMLElement>) => {
    if (!pointers.current.delete(e.pointerId)) return
    gesture.current = null
    setBusy(null)
    if (emptyTap.current && pointers.current.size === 0) onSelect(null)
    emptyTap.current = false
  }

  return {
    busy,
    handlers: { onPointerDown, onPointerMove, onPointerUp: onPointerEnd, onPointerCancel: onPointerEnd },
  }
}
