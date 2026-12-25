import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react'
import { CHARACTERS, FACE_IDS, FACE_MASK, SHAPES, SHAPE_IDS, type FaceFrame, type FaceId, type ShapeId } from '../card/data'
import { PhotoCut, maskStyle } from '../card/PhotoCut'
import { MAX_TILT, MAX_ZOOM, angleOf, autoFit, cutFace, fit, minZoom, sizeIn, type Photo, type View } from '../lib/facePhoto'
import './FaceEditor.css'

type Pt = { x: number; y: number }
type Slide = 'zoom' | 'tilt' | 'light'
const SLIDES: Record<Slide, { name: string; d: string }> = {
  zoom: { name: 'Phóng', d: 'M10.5 4a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13M15.5 15.5L21 21M10.5 7.5v6M7.5 10.5h6' },
  tilt: { name: 'Nghiêng', d: 'M4 20h16M4 20L15 5M12 20a9 9 0 0 0-3.2-6.5' },
  light: { name: 'Sáng', d: 'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2' },
}
const isShape = (f: FaceFrame): f is ShapeId => Object.hasOwn(SHAPES, f)

type Props = {
  photo: Photo
  view?: View
  frame: FaceFrame
  onSwap: (frame: FaceFrame) => void
  onCancel: () => void
  onDone: (src: string, frame: FaceFrame, view: View) => void
}

/** Căn mặt vào khuôn: thấy ngay mặt mình trong nhân vật, kéo và phóng cho vừa */
export function FaceEditor({ photo, view: initial, frame: firstFrame, onSwap, onCancel, onDone }: Props) {
  const [view, setView] = useState<View>(() => (initial ? fit(photo, initial, isShape(firstFrame)) : autoFit(photo, isShape(firstFrame))))
  const [frame, setFrame] = useState(firstFrame)
  /** Dán thành hình thì ảnh phải kín cả ô vuông, gắn vào nhân vật thì chỉ cần kín lỗ mặt */
  const whole = isShape(frame)
  const [slide, setSlide] = useState<Slide>('zoom')
  const [moving, setMoving] = useState(false)
  const root = useRef<HTMLDivElement>(null)
  const stage = useRef<HTMLDivElement>(null)
  const hole = useRef<HTMLDivElement>(null)
  const points = useRef(new Map<number, Pt>())
  const start = useRef<{ view: View; at: Pt; dist: number; angle: number } | null>(null)

  const change = (p: Partial<View>) => setView((v) => fit(photo, { ...v, ...p }, whole))

  const [room, setRoom] = useState(0)
  useLayoutEffect(() => {
    const el = stage.current!
    const measureRoom = () => setRoom(Math.min(el.clientWidth, el.clientHeight))
    measureRoom()
    const ro = new ResizeObserver(measureRoom)
    ro.observe(el)
    return () => ro.disconnect()
  }, [])
  useEffect(() => { root.current?.focus() }, [])
  // Lăn chuột hoặc chụm trên bàn di để phóng
  useEffect(() => {
    const el = stage.current!
    const onWheel = (e: WheelEvent) => {
      e.preventDefault()
      const step = Math.max(-60, Math.min(60, e.deltaMode === 1 ? e.deltaY * 16 : e.deltaY))
      setView((v) => fit(photo, { ...v, zoom: v.zoom * Math.exp(-step * (e.ctrlKey ? 0.01 : 0.002)) }, whole))
    }
    el.addEventListener('wheel', onWheel, { passive: false })
    return () => el.removeEventListener('wheel', onWheel)
  }, [photo, whole])

  // Một ngón để dời, hai ngón để phóng và xoay quanh điểm giữa hai ngón
  const measure = () => {
    const [a, b] = [...points.current.values()]
    return b
      ? { at: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }, dist: Math.max(1, Math.hypot(b.x - a.x, b.y - a.y)), angle: (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI }
      : { at: a, dist: 0, angle: 0 }
  }
  const toFrame = (e: PointerEvent): Pt => {
    const r = hole.current!.getBoundingClientRect()
    return { x: (e.clientX - r.left) / r.width - 0.5, y: (e.clientY - r.top) / r.width - 0.5 }
  }
  const down = (e: PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 || points.current.size >= 2) return
    e.currentTarget.setPointerCapture(e.pointerId)
    points.current.set(e.pointerId, toFrame(e))
    start.current = { view, ...measure() }
    setMoving(true)
  }
  const move = (e: PointerEvent<HTMLDivElement>) => {
    const s = start.current
    if (!s || !points.current.has(e.pointerId)) return
    points.current.set(e.pointerId, toFrame(e))
    const m = measure()
    if (!s.dist) return change({ x: s.view.x + m.at.x - s.at.x, y: s.view.y + m.at.y - s.at.y })
    const turn = ((m.angle - s.angle + 540) % 360) - 180
    const next = fit(photo, { ...s.view, zoom: (s.view.zoom * m.dist) / s.dist, tilt: s.view.tilt + turn }, whole)
    const k = sizeIn(photo, next).w / sizeIn(photo, s.view).w
    const a = ((next.tilt - s.view.tilt) * Math.PI) / 180
    const [dx, dy] = [(s.view.x - s.at.x) * k, (s.view.y - s.at.y) * k]
    change({ zoom: next.zoom, tilt: next.tilt, x: m.at.x + dx * Math.cos(a) - dy * Math.sin(a), y: m.at.y + dx * Math.sin(a) + dy * Math.cos(a) })
  }
  const up = (e: PointerEvent<HTMLDivElement>) => {
    if (!points.current.delete(e.pointerId)) return
    // Còn một ngón thì đo lại từ đầu cho ảnh khỏi giật
    start.current = points.current.size ? { view, ...measure() } : null
    if (!points.current.size) setMoving(false)
  }
  const key = (e: KeyboardEvent) => {
    const arrows: Record<string, [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }
    const d = arrows[e.key]
    if (!d) return
    e.preventDefault()
    change({ x: view.x + d[0] * 0.02, y: view.y + d[1] * 0.02 })
  }

  const swapTo = (id: FaceFrame) => {
    setFrame(id)
    setView((v) => fit(photo, v, isShape(id)))
  }

  const { w, h } = sizeIn(photo, view)
  const pic = (
    <img
      className="face-photo"
      src={photo.src}
      alt=""
      draggable={false}
      style={{ left: `${(0.5 + view.x) * 100}%`, top: `${(0.5 + view.y) * 100}%`, width: `${w * 100}%`, height: `${h * 100}%`, transform: `translate(-50%, -50%) rotate(${angleOf(view)}deg) scaleX(${view.flip ? -1 : 1})` }}
    />
  )
  const inner = <>{pic}{view.light !== 0 && <i className="face-light" style={{ background: view.light > 0 ? '#fff' : '#000', opacity: Math.abs(view.light) }} />}</>
  // Khung nhìn rộng hơn khuôn mặt một chút để thấy cả mũ, tai, sừng
  const side = room * (isShape(frame) ? 0.76 : 0.56)
  const who = isShape(frame) ? null : CHARACTERS[frame]
  const [fx, fy, fw] = who ? who.face.at : [0, 0, 1]
  const bodyH = who ? (who.box.height / who.box.width) * 100 : 0
  const placed = who && { left: `${(-fx / fw) * 100}%`, top: `${((-fy * bodyH) / fw)}%`, width: `${100 / fw}%`, height: `${bodyH / fw}%` }

  // Thẻ QR hoặc thẻ lộc che bớt cằm, vẽ ra để khách căn cho khỏi mất miệng
  const unit = who ? (fw * who.box.width) / 100 : 1
  const cover = who && { left: `${(125 - who.box.left - fx * who.box.width) / unit}%`, top: `${(who.slot.top - who.box.top - fy * who.box.height) / unit}%`, width: `${140 / unit}%`, height: `${165 / unit}%`, transform: `rotate(${who.slot.angle}deg)` }

  const range = { zoom: [minZoom(photo, view, whole), MAX_ZOOM, 0.01], tilt: [-MAX_TILT, MAX_TILT, 0.5], light: [-0.8, 0.8, 0.02] }[slide]
  const shown = { zoom: `${view.zoom.toFixed(1)}×`, tilt: `${Math.round(view.tilt)}°`, light: `${view.light > 0 ? '+' : ''}${Math.round(view.light * 100)}` }[slide]

  return (
    <div ref={root} className="face-ed" role="dialog" aria-modal="true" aria-label="Căn chỉnh ảnh" tabIndex={-1} onKeyDown={(e) => e.key === 'Escape' && onCancel()}>
      <div className="face-top">
        <button type="button" aria-label="Huỷ" onClick={onCancel}><Icon d="M6 6l12 12M18 6L6 18" size={24} /></button>
        <h2>Căn cho vừa mặt</h2>
        <button type="button" className="face-swap" onClick={() => onSwap(frame)}>Đổi ảnh</button>
      </div>

      <div ref={stage} className={`face-stage${moving ? ' is-moving' : ''}`} role="group" aria-label="Kéo để dời ảnh, dùng phím mũi tên cũng được" tabIndex={0} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onKeyDown={key}>
        <div ref={hole} className="face-frame" style={{ width: side, height: side, top: who ? '3%' : 0 }}>
          {who && placed ? (
            <>
              <img className="face-body" src={who.face.body} alt="" style={placed} />
              <div className="face-ghost">{pic}</div>
              <div className="face-hole face-mask" style={maskStyle(`url(${FACE_MASK})`)}>{inner}</div>
              <img className="face-shade" src={who.face.shade} alt="" style={{ inset: 0, width: '100%', height: '100%' }} />
              {cover && <div className="face-cover" style={cover}><span>Thẻ che chỗ này</span></div>}
              {frame === 'lion' && <img className="face-body" src={who.front} alt="" style={placed} />}
            </>
          ) : (
            <>
              <div className="face-ghost">{pic}</div>
              <PhotoCut shape={frame as ShapeId}>{inner}</PhotoCut>
            </>
          )}
        </div>
      </div>

      <div className="face-panel">
        <div className="face-tools">
          {(Object.keys(SLIDES) as Slide[]).map((id) => (
            <button key={id} type="button" aria-pressed={slide === id} onClick={() => setSlide(id)}><Icon d={SLIDES[id].d} />{SLIDES[id].name}</button>
          ))}
          <button type="button" className="is-icon" aria-label="Lật ngang" onClick={() => change({ flip: !view.flip, x: -view.x, tilt: -view.tilt, quarter: (4 - view.quarter) % 4 })}><Icon d="M12 3v18M9 7L3 18h6zM15 7l6 11h-6z" /></button>
          <button type="button" className="is-icon" aria-label="Xoay một phần tư vòng" onClick={() => change({ quarter: (view.quarter + 1) % 4, x: -view.y, y: view.x })}><Icon d="M20 11a8 8 0 1 0-2.3 6.3M20 5v6h-6" /></button>
        </div>
        <label className="face-slide">
          <input type="range" aria-label={SLIDES[slide].name} min={range[0]} max={range[1]} step={range[2]} value={view[slide]} onChange={(e) => change({ [slide]: Number(e.target.value) })} />
          <output>{shown}</output>
        </label>
        <div className="face-kinds" role="group" aria-label="Gắn vào đâu">
          {FACE_IDS.map((id: FaceId) => (
            <button key={id} type="button" aria-pressed={frame === id} onClick={() => swapTo(id)}><span><img src={CHARACTERS[id].body} alt="" /></span>{CHARACTERS[id].name}</button>
          ))}
          {SHAPE_IDS.map((id) => (
            <button key={id} type="button" aria-pressed={frame === id} onClick={() => swapTo(id)}><span><svg viewBox="0 0 100 100" aria-hidden="true"><path d={SHAPES[id].d} /></svg></span>{SHAPES[id].name}</button>
          ))}
        </div>
        <p className="face-note">Chỉ dùng ảnh của bạn, hoặc của người đã đồng ý nhé</p>
        <button type="button" className="btn btn-main" onClick={() => onDone(cutFace(photo, view, whole), frame, view)}>{isShape(frame) ? 'Dán lên lì xì' : 'Gắn vào nhân vật'}</button>
      </div>
    </div>
  )
}

function Icon({ d, size = 19 }: { d: string; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d} /></svg>
  )
}
