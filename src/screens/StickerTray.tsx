import { useRef, useState, type PointerEvent } from 'react'
import { STICKERS, STICKER_KINDS, stickerSrc, type StickerKind } from '../card/data'
import { calmMotion } from '../motion/useParallax'

type Drag = { kind: StickerKind; x: number; y: number; lean: number; w: number; back?: boolean }
type Props = {
  full: boolean
  sizeOf: (kind: StickerKind) => number
  /** Khung thiệp trên màn hình, để biết thả trúng hay không */
  cardRect: () => DOMRect | undefined
  onTap: (kind: StickerKind) => void
  onDrop: (kind: StickerKind, clientX: number, clientY: number) => void
  onHover: (over: boolean) => void
  /** Ảnh khách đã cắt, chưa có thì null */
  face: string | null
  onPhoto: () => void
}

export function Camera() {
  return (
    <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M4 8h3l2-3h6l2 3h3v11H4zM12 10a3 3 0 1 0 0 6.5 3 3 0 0 0 0-6.5" />
    </svg>
  )
}

/** Khay sticker: chạm để dán, hoặc kéo thẳng lên thiệp rồi thả */
export function StickerTray({ full, sizeOf, cardRect, onTap, onDrop, onHover, face, onPhoto }: Props) {
  const [drag, setDrag] = useState<Drag | null>(null)
  const from = useRef<{ id: number; x: number; y: number; moved: boolean } | null>(null)
  const skipClick = useRef(false)

  const inside = (x: number, y: number) => {
    const r = cardRect()
    return !!r && x >= r.left && x <= r.right && y >= r.top && y <= r.bottom
  }

  const down = (e: PointerEvent<HTMLButtonElement>) => {
    if (e.button !== 0 || from.current) return
    skipClick.current = false
    from.current = { id: e.pointerId, x: e.clientX, y: e.clientY, moved: false }
    e.currentTarget.setPointerCapture(e.pointerId)
  }
  const move = (e: PointerEvent<HTMLButtonElement>, kind: StickerKind) => {
    const f = from.current
    if (!f || f.id !== e.pointerId || full) return
    if (!f.moved && Math.hypot(e.clientX - f.x, e.clientY - f.y) < 8) return
    f.moved = true
    const w = (sizeOf(kind) * (cardRect()?.width ?? 390)) / 390
    setDrag((d) => ({ kind, x: e.clientX, y: e.clientY, w, lean: Math.max(-22, Math.min(22, (e.clientX - (d?.x ?? e.clientX)) * 1.6)) }))
    onHover(inside(e.clientX, e.clientY))
  }
  const end = (e: PointerEvent<HTMLButtonElement>, kind: StickerKind, cancelled = false) => {
    const f = from.current
    if (!f || f.id !== e.pointerId) return
    from.current = null
    onHover(false)
    if (!f.moved) return
    skipClick.current = true
    if (!cancelled && inside(e.clientX, e.clientY)) {
      setDrag(null)
      onDrop(kind, e.clientX, e.clientY)
    } else if (cancelled || calmMotion()) setDrag(null)
    else {
      // Thả trượt ra ngoài thì sticker bay về khay
      setDrag((d) => d && { ...d, x: f.x, y: f.y, lean: 0, back: true })
      setTimeout(() => setDrag((d) => (d?.back ? null : d)), 260)
    }
  }

  return (
    <>
      {full && <p className="tray-hint">Lì xì đầy rồi, xoá bớt để dán thêm nhé</p>}
      <div className="tray">
        <button type="button" className="tray-photo" disabled={full} onClick={onPhoto}>
          {face ? <img src={face} alt="" /> : <Camera />}
          Ảnh của bạn
        </button>
        {STICKER_KINDS.map((k) => (
          <button
            key={k}
            type="button"
            aria-label={`Dán ${STICKERS[k].name}`}
            disabled={full}
            className={drag?.kind === k ? 'is-out' : ''}
            onPointerDown={down}
            onPointerMove={(e) => move(e, k)}
            onPointerUp={(e) => end(e, k)}
            onPointerCancel={(e) => end(e, k, true)}
            onContextMenu={(e) => e.preventDefault()}
            onClick={() => {
              if (skipClick.current) skipClick.current = false
              else onTap(k)
            }}
          >
            <img src={stickerSrc(k)} alt="" draggable={false} />
          </button>
        ))}
      </div>
      {drag && (
        <img
          className={`tray-ghost${drag.back ? ' is-back' : ''}`}
          src={stickerSrc(drag.kind)}
          alt=""
          style={{ width: drag.w, transform: `translate(${drag.x}px, ${drag.y}px) translate(-50%, -50%) rotate(${drag.lean}deg) scale(${drag.back ? 0.5 : 1.12})` }}
        />
      )}
    </>
  )
}
