import { useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from 'react'
import { CardBackground, CardView, QR_ID } from '../card/CardView'
import {
  BACKGROUNDS, BACKGROUND_IDS, CAPTION_MAX, CARD_H, CARD_W, CHARACTERS, CHARACTER_IDS, FACE_IDS, SHAPES, hasPhotoSticker, EFFECTS, EFFECT_IDS, FRAMES, FRAME_IDS,
  MAX_STICKERS, MAX_STICKER_W, MIN_STICKER_W, QR_BOX, STICKERS, TEMPLATES, lookOf, newCard, withCharacter,
  type Card, type CharacterId, type EffectId, type FaceFrame, type ShapeId, type Sticker, type StickerKind,
} from '../card/data'
import type { Word } from '../card/Words'
import { moveLayer } from '../card/layers'
import { clamp, useStickerGestures } from '../card/useStickerGestures'
import { photoFromFile, photoFromSrc, type Photo, type View } from '../lib/facePhoto'
import { BackLink } from '../components'
import { Link } from '../router'
import { useBackClose } from '../lib/useBackClose'
import { FaceEditor } from './FaceEditor'
import { Camera, StickerTray } from './StickerTray'
import { TextTab } from './TextTab'
import './Decorate.css'

type Tab = 'Nhân vật' | 'Sticker' | 'Chữ' | 'Hiệu ứng' | 'Nền' | 'Thẻ'

// Sticker mới rơi lần lượt vào các chỗ này để không chồng lên nhau và không che mặt nhân vật
const SPOTS = [[62, 226], [328, 336], [60, 366], [326, 206], [118, 96], [272, 96]] as const
const TEXT_SPOTS = [[195, 74], [195, 150]] as const

// Giữ ảnh gốc trong lúc mở web, để sửa lại không bị mờ. Đóng web là mất
let lastEdit: { photo: Photo; view: View; src: string } | null = null

type Props = { card: Card; setCard: (update: (c: Card) => Card) => void }

export function Decorate({ card, setCard }: Props) {
  const look = lookOf(card)
  const tabs: Tab[] = ['Sticker', 'Chữ', 'Hiệu ứng', 'Nhân vật']
  if (!look.bgLocked) tabs.push('Nền')
  if (look.slot) tabs.push('Thẻ')
  const [picked, setTab] = useState<Tab>('Sticker')
  const tab = tabs.includes(picked) ? picked : 'Sticker'
  const [selected, setSelected] = useState<number | null>(null)
  const added = useRef(0)
  /** Dòng chữ của mẫu đang sửa */
  const [wordKey, setWordKey] = useState<Omit<Word, 'text'> | null>(null)

  const patch = (p: Partial<Card>) => setCard((c) => ({ ...c, ...p }))
  const edit = (id: number, p: Partial<Sticker>) =>
    setCard((c) => {
      if (id !== QR_ID) return { ...c, stickers: c.stickers.map((s) => (s.id === id ? { ...s, ...p } : s)) }
      if (p.x === undefined || p.y === undefined) return c
      return { ...c, qrAt: { x: clamp(p.x, QR_BOX.minX, QR_BOX.maxX), y: clamp(p.y, QR_BOX.minY, QR_BOX.maxY) } }
    })
  const remove = (id: number) => {
    setCard((c) => ({ ...c, stickers: c.stickers.filter((s) => s.id !== id) }))
    setSelected(null)
  }

  const pickCharacter = (id: CharacterId | null) => {
    setCard((c) => withCharacter(c, id))
    setSelected(null)
    setWordKey(null)
  }

  const full = card.stickers.length >= MAX_STICKERS
  // Chạm vào chữ thì mở luôn chỗ sửa chữ, chạm sticker thì về khay sticker
  const select = (id: number | null) => {
    setSelected(id)
    setWordKey(null)
    const hit = card.stickers.find((s) => s.id === id)
    if (hit?.kind === 'text') setTab('Chữ')
    else if (hit && tab === 'Chữ') setTab('Sticker')
  }

  const stage = useRef<HTMLDivElement>(null)
  const [hover, setHover] = useState(false)
  const [spark, setSpark] = useState<{ x: number; y: number; n: number } | null>(null)

  const insert = (s: Omit<Sticker, 'id'>) => {
    if (full) return
    const id = Math.max(0, ...card.stickers.map((it) => it.id)) + 1
    setCard((c) => ({ ...c, stickers: [...c.stickers, { ...s, id }] }))
    setSelected(id)
    setWordKey(null)
    setSpark((old) => ({ x: s.x, y: s.y, n: (old?.n ?? 0) + 1 }))
  }
  const sizeOf = (kind: StickerKind) => (kind.startsWith('t_') ? 170 : STICKERS[kind].ratio > 1.5 ? 54 : 88)
  const add = (kind: StickerKind) => {
    const spots = kind.startsWith('t_') ? TEXT_SPOTS : SPOTS
    const [x, y] = spots[added.current++ % spots.length]
    insert({ kind, x, y, w: sizeOf(kind), r: 0 })
  }

  const file = useRef<HTMLInputElement>(null)
  const [editor, setEditor] = useState<{ photo: Photo; view?: View; frame: FaceFrame; sticker?: number; n: number } | null>(null)
  useBackClose(!!editor, () => setEditor(null))
  const [photoNote, setPhotoNote] = useState('')
  const wanted = useRef<{ frame: FaceFrame; sticker?: number }>({ frame: 'plush' })
  const choosePhoto = (frame: FaceFrame, sticker?: number) => {
    wanted.current = { frame, sticker }
    setPhotoNote('')
    file.current!.click()
  }
  const onPhotoFile = async (f: File | undefined) => {
    if (!f) return
    const photo = await photoFromFile(f).catch(() => null)
    if (photo) setEditor((old) => ({ photo, ...wanted.current, n: (old?.n ?? 0) + 1 }))
    else setPhotoNote('Không mở được ảnh này. Bạn thử ảnh khác nhé.')
  }
  const editPhoto = async (frame: FaceFrame, sticker?: number) => {
    const src = card.face!.src
    if (lastEdit?.src === src) return setEditor({ ...lastEdit, frame, sticker, n: 0 })
    const photo = await photoFromSrc(src).catch(() => null)
    if (photo) setEditor({ photo, view: { x: 0, y: 0, zoom: 1, tilt: 0, quarter: 0, flip: false, light: 0 }, frame, sticker, n: 0 })
  }
  const ownFace = FACE_IDS.find((id) => CHARACTERS[id].body === look.figure?.body)
  const onPhotoDone = (src: string, frame: FaceFrame, view: View) => {
    lastEdit = { photo: editor!.photo, view, src }
    const id = editor!.sticker
    setEditor(null)
    if (!Object.hasOwn(SHAPES, frame)) {
      const who = frame as CharacterId
      setCard((c) => {
        const next = { ...c, face: { src, on: true } }
        return ownFace === who ? next : withCharacter(next, who)
      })
      setSelected(null)
      return
    }
    const shape = frame as ShapeId
    setCard((c) => ({ ...c, face: { src, on: c.face?.on ?? false } }))
    if (id !== undefined) edit(id, { shape })
    else insert({ kind: 'photo', shape, x: 72, y: 236, w: 108, r: -6 })
  }
  const dropFace = () => setCard((c) => ({ ...c, face: c.face && hasPhotoSticker(c) ? { ...c.face, on: false } : null }))

  const pickWord = (w: Omit<Word, 'text'>) => {
    setSelected(null)
    setWordKey(w)
    setTab('Chữ')
  }
  const wordText = (w: Omit<Word, 'text'>) => (w.k === 'caption' ? card.caption : (card.words[w.k] ?? w.base))
  const word = wordKey && tab === 'Chữ' ? { ...wordKey, text: wordText(wordKey) } : null
  const writeWord = (text: string | null) => setCard((c) => {
    if (!wordKey) return c
    if (wordKey.k === 'caption') return { ...c, caption: text ?? wordKey.base }
    const { [wordKey.k]: _, ...rest } = c.words
    return { ...c, words: text === null || text === wordKey.base ? rest : { ...rest, [wordKey.k]: text } }
  })
  const pressed = useRef({ x: 0, y: 0 })
  /** Bấm trúng hoặc sát chữ của mẫu thì mở chỗ sửa. Sticker nằm trên thì sticker được chọn trước */
  const tapWord = (x: number, y: number) => {
    if (Math.hypot(x - pressed.current.x, y - pressed.current.y) > 8) return
    const top = document.elementFromPoint(x, y)
    const over = top?.closest<HTMLElement>('[data-sticker]')
    if (top?.closest('.sel') || (over && Number(over.dataset.sticker) !== QR_ID)) return
    let best: { el: HTMLElement; far: number } | null = null
    for (const el of stage.current!.querySelectorAll<HTMLElement>('[data-word]')) {
      const range = document.createRange()
      range.selectNodeContents(el)
      for (const r of el.textContent ? range.getClientRects() : [el.getBoundingClientRect()]) {
        const far = Math.hypot(Math.max(r.left - x, 0, x - r.right), Math.max(r.top - y, 0, y - r.bottom))
        if (far <= 14 && (!best || far < best.far)) best = { el, far }
      }
    }
    const { word: k, base, max } = best?.el.dataset ?? {}
    if (k) pickWord({ k, base: base ?? '', max: Number(max) })
  }

  const cardRect = () => stage.current?.getBoundingClientRect()
  const drop = (kind: StickerKind, clientX: number, clientY: number) => {
    const r = cardRect()
    if (r) insert({ kind, x: clamp(((clientX - r.left) * CARD_W) / r.width, 0, CARD_W), y: clamp(((clientY - r.top) * CARD_H) / r.height, 0, CARD_H), w: sizeOf(kind), r: 0 })
  }

  const at = card.qrAt ?? { x: CARD_W / 2, y: (look.slot?.top ?? 0) + QR_BOX.h / 2 }
  const movable: Sticker[] = look.freeQr ? [...card.stickers, { id: QR_ID, kind: 'text', ...at, w: QR_BOX.w, r: 0 }] : card.stickers
  const { busy, handlers } = useStickerGestures({ stickers: movable, selected, onSelect: select, onChange: edit })
  const current = card.stickers.find((s) => s.id === selected)
  const canMove = (up: boolean) => !!current && !!moveLayer(card, current.id, up)
  const move = (up: boolean) => setCard((c) => (current && moveLayer(c, current.id, up)) || c)

  // Máy tính: lăn chuột hoặc chụm trên bàn di để phóng hình đang chọn
  const zoom = useRef<(k: number) => boolean>(() => false)
  zoom.current = (k) => {
    if (!current) return false
    edit(current.id, { w: clamp(current.w * k, MIN_STICKER_W, MAX_STICKER_W) })
    return true
  }
  useEffect(() => {
    const el = stage.current!
    const onWheel = (e: WheelEvent) => {
      const step = clamp(e.deltaMode === 1 ? e.deltaY * 16 : e.deltaY, -60, 60)
      // Chụm trên bàn di chuột được trình duyệt báo như Ctrl + lăn, với bước rất nhỏ
      if (zoom.current(Math.exp(-step * (e.ctrlKey ? 0.01 : 0.002))) || e.ctrlKey) e.preventDefault()
    }
    el.addEventListener('wheel', onWheel, { passive: false })
    return () => el.removeEventListener('wheel', onWheel)
  }, [])

  const onStickerKey = (id: number, e: KeyboardEvent) => {
    const s = card.stickers.find((it) => it.id === id)
    if (!s) return
    const step = e.shiftKey ? 20 : 5
    const moves: Record<string, Partial<Sticker>> = {
      ArrowLeft: { x: clamp(s.x - step, 0, CARD_W) },
      ArrowRight: { x: clamp(s.x + step, 0, CARD_W) },
      ArrowUp: { y: clamp(s.y - step, 0, CARD_H) },
      ArrowDown: { y: clamp(s.y + step, 0, CARD_H) },
    }
    if (moves[e.key]) edit(id, moves[e.key])
    else if (e.key === 'Delete' || e.key === 'Backspace') remove(id)
    else if (e.key === 'Enter' || e.key === ' ') setSelected(id)
    else return
    e.preventDefault()
  }

  return (
    <>
    <main className="deco" inert={!!editor}>
      <div className="deco-stage">
        <div ref={stage} className={`deco-card is-shared${hover ? ' is-over' : ''}`}>
          <CardView card={card} editing={{ selected, lifted: busy === 'drag', onStickerKey, word: word?.k ?? null, onWord: pickWord, showWords: tab === 'Chữ' }} {...handlers} onPointerDownCapture={(e) => { pressed.current = { x: e.clientX, y: e.clientY } }} onClick={(e) => e.detail && tapWord(e.clientX, e.clientY)} />
          {spark && (
            <div key={spark.n} className="spark" style={{ left: `${(spark.x / CARD_W) * 100}%`, top: `${(spark.y / CARD_H) * 100}%` }} aria-hidden="true">
              {Array.from({ length: 10 }, (_, i) => <i key={i} style={{ transform: `rotate(${i * 36}deg)` }} />)}
            </div>
          )}
          {current && !busy && (
            // Sticker nằm thấp thì thanh nhảy lên trên để không che nó
            <div className={`deco-tools${current.y > 380 ? ' at-top' : ''}`} role="toolbar" aria-label="Chỉnh sticker">
              <Tool label="Nhỏ lại" d="M5 12h14" onClick={() => edit(current.id, { w: Math.max(MIN_STICKER_W, current.w * 0.87) })} />
              <Tool label="To lên" d="M12 5v14M5 12h14" onClick={() => edit(current.id, { w: Math.min(MAX_STICKER_W, current.w * 1.15) })} />
              <Tool label="Xoay" d="M20 11a8 8 0 1 0-2.3 6.3M20 5v6h-6" onClick={() => edit(current.id, { r: (current.r + 15) % 360 })} />
              <Tool label="Lên trên" d="M4 17l8 4 8-4M12 14V3M7 8l5-5 5 5" off={!canMove(true)} onClick={() => move(true)} />
              <Tool label="Xuống dưới" d="M4 7l8-4 8 4M12 10v11M7 16l5 5 5-5" off={!canMove(false)} onClick={() => move(false)} />
              {current.kind === 'photo' && <Tool label="Sửa ảnh" d="M4 20l1-5L16 4l4 4L9 19zM13 7l4 4" onClick={() => editPhoto(current.shape ?? 'circle', current.id)} />}
              <Tool label="Xoá sticker" d="M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13" onClick={() => remove(current.id)} />
            </div>
          )}
        </div>
      </div>
      {photoNote && <p className="alert photo-note" role="alert">{photoNote}</p>}
      <BackLink to={TEMPLATES[card.template].hasQr && card.withQr ? '/qr' : '/mau'} />
      <span className="step">Bước 1/3</span>

      <section className="deco-panel">
        <div className="deco-tabs" role="tablist">
          {tabs.map((t) => (
            <button key={t} type="button" role="tab" aria-selected={tab === t} onClick={() => { setTab(t); setWordKey(null) }}>
              {t === 'Thẻ' ? (card.withQr ? 'Mã QR' : 'Thẻ lộc') : t}
            </button>
          ))}
        </div>

        <div className={`deco-body${tab === 'Sticker' ? ' is-tray' : ''}`} role="tabpanel" aria-label={tab} key={tab}>
          {tab === 'Nhân vật' && (
            <>
              <div className="pick-chars">
                {/* Mẫu không có chỗ đặt mã thì không quay về được khi thiệp đã có mã */}
                {!(card.withQr && !TEMPLATES[card.template].hasQr) && (
                  <Pick on={!card.character} onClick={() => pickCharacter(null)} name={card.template === 'T0' ? 'Không có' : 'Theo mẫu'}>
                    <TemplateThumb card={card} />
                  </Pick>
                )}
                {CHARACTER_IDS.map((id) => (
                  <Pick key={id} on={card.character === id} onClick={() => pickCharacter(id)} name={CHARACTERS[id].name}>
                    <img src={CHARACTERS[id].body} alt="" />
                  </Pick>
                ))}
              </div>
              <div className="face-row">
                {card.face?.on && ownFace ? (
                  <>
                    <button type="button" onClick={() => editPhoto(ownFace)}><img src={card.face.src} alt="" />Chỉnh mặt</button>
                    <button type="button" onClick={dropFace}>Bỏ mặt</button>
                  </>
                ) : (
                  <button type="button" className="is-main" onClick={() => (card.face ? editPhoto(ownFace ?? 'plush') : choosePhoto(ownFace ?? 'plush'))}><Camera />Gắn mặt bạn vào nhân vật</button>
                )}
              </div>
            </>
          )}

          {tab === 'Sticker' && <StickerTray full={full} sizeOf={sizeOf} cardRect={cardRect} onTap={add} onDrop={drop} onHover={setHover} face={card.face?.src ?? null} onPhoto={() => (card.face ? insert({ kind: 'photo', shape: 'circle', x: 72, y: 236, w: 108, r: -6 }) : choosePhoto(ownFace ?? 'circle'))} />}

          {tab === 'Chữ' && (
            <TextTab
              word={word}
              onWord={writeWord}
              hasWords={!!look.slot || (!card.character && card.template !== 'T0')}
              current={current?.kind === 'text' ? current : undefined}
              full={full}
              onAdd={(text) => insert({ kind: 'text', text, font: 'phudu', color: 'red', x: 195, y: 124 + (added.current++ % 3) * 52, w: 150, r: 0 })}
              onEdit={(p) => current && edit(current.id, p)}
            />
          )}

          {tab === 'Hiệu ứng' && (
            <div className="pick-fx">
              {EFFECT_IDS.map((id) => (
                <button key={id} type="button" aria-pressed={card.effect === id} onClick={() => patch({ effect: id })}>
                  <EffectIcon id={id} />
                  {EFFECTS[id]}
                </button>
              ))}
            </div>
          )}

          {tab === 'Nền' && (
            <div className="pick-bgs">
              {!card.character && card.template !== 'T0' && (
                <Pick on={!card.background} onClick={() => patch({ background: null })} name="Theo mẫu">
                  <CardBackground bg={TEMPLATES[card.template].bg} />
                </Pick>
              )}
              {BACKGROUND_IDS.map((id) => (
                <Pick key={id} on={(card.background ?? (card.template === 'T0' ? 'paper' : null)) === id} onClick={() => patch({ background: id })} name={BACKGROUNDS[id].name}>
                  <CardBackground bg={BACKGROUNDS[id]} />
                </Pick>
              ))}
            </div>
          )}

          {tab === 'Thẻ' && (
            <div className="qr-form">
              <label>
                {card.withQr ? 'Cỡ mã' : 'Cỡ thẻ'}
                <input type="range" min={92} max={108} value={card.qrSize} onChange={(e) => patch({ qrSize: Number(e.target.value) })} />
              </label>
              <div className="qr-frames">
                {FRAME_IDS.map((id) => (
                  <button key={id} type="button" aria-pressed={card.frame === id} onClick={() => patch({ frame: id })}>
                    <i style={{ borderColor: FRAMES[id].swatch }} />
                    {FRAMES[id].name}
                  </button>
                ))}
              </div>
              {!look.slot?.noCaption && <label>
                Chữ
                <input type="text" maxLength={CAPTION_MAX} value={card.caption} onChange={(e) => patch({ caption: e.target.value })} />
              </label>}
              {!card.withQr && <Link to="/qr" className="text-link">Thêm mã QR của bạn</Link>}
            </div>
          )}
        </div>

        <div className="deco-next">
          <Link to="/loi-chuc" className="btn btn-main">Tiếp: viết lời chúc</Link>
        </div>
      </section>
    </main>
    <input ref={file} type="file" accept="image/*" hidden aria-label="Chọn ảnh mặt" onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; onPhotoFile(f) }} />
    {editor && <FaceEditor key={editor.n} photo={editor.photo} view={editor.view} frame={editor.frame} onSwap={(frame) => choosePhoto(frame, editor.sticker)} onCancel={() => setEditor(null)} onDone={onPhotoDone} />}
    </>
  )
}

/** Mẫu gốc thu nhỏ, chưa có nhân vật và đồ trang trí */
function TemplateThumb({ card }: { card: Card }) {
  return <CardView card={{ ...newCard(card.template, card, card.withQr), stickers: [], effect: 'none' }} />
}

const EFFECT_IMG: Partial<Record<EffectId, string>> = { petals: 'hoadao', mai: 'hoamai', lixi: 'lixi', lanterns: 'lantern' }
const EFFECT_PATH: Partial<Record<EffectId, [string, string]>> = {
  none: ['#7a4b3a', 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18M6 6l12 12'],
  hearts: ['#f0567f', 'M12 20C4 14 3 10 3 8a4.5 4.5 0 0 1 9-1 4.5 4.5 0 0 1 9 1c0 2-1 6-9 12'],
  fireworks: ['#c4161f', 'M12 3v5M12 16v5M3 12h5M16 12h5M5.6 5.6l3.5 3.5M14.9 14.9l3.5 3.5M18.4 5.6l-3.5 3.5M9.1 14.9l-3.5 3.5'],
  gold: ['#b9811f', 'M12 3c1 6 3 8 9 9-6 1-8 3-9 9-1-6-3-8-9-9 6-1 8-3 9-9'],
  confetti: ['#2f9e6b', 'M5 5l3 3M12 3v4M19 6l-3 3M4 13h4M17 14l3 2M12 12l2 3M7 18l2-2M14 20l2-1'],
}
function EffectIcon({ id }: { id: EffectId }) {
  const img = EFFECT_IMG[id]
  if (img) return <img src={`/img/s_${img}.webp`} alt="" />
  const [color, d] = EFFECT_PATH[id]!
  return (
    <svg viewBox="0 0 24 24" fill={id === 'hearts' || id === 'gold' ? color : 'none'} stroke={color} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={d} />
    </svg>
  )
}

function Tool({ label, d, off, onClick }: { label: string; d: string; off?: boolean; onClick: () => void }) {
  return (
    <button type="button" aria-label={label} disabled={off} onClick={onClick}>
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d={d} />
      </svg>
    </button>
  )
}

function Pick({ on, name, onClick, children }: { on: boolean; name: string; onClick: () => void; children: ReactNode }) {
  return (
    <button type="button" className="pick" aria-pressed={on} onClick={onClick}>
      <span>{children}</span>
      {name}
    </button>
  )
}
