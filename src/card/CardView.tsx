import { useLayoutEffect, useRef, useState, type HTMLAttributes, type KeyboardEvent } from 'react'
import { CAPTION_MAX, CAPTION_ONLY, CAPTION_QR, CARD_H, CARD_W, FACE_MASK, FRAMES, QR_BOX, STICKERS, TEXT_COLORS, TEXT_FONTS, isFar, lipHidden, lookOf, stickerSrc, textSize, type Card, type Figure, type Sticker } from './data'
import { EffectLayer } from './EffectLayer'
import { PhotoCut, maskStyle } from './PhotoCut'
import { QrCode } from './QrCode'
import { Scaled } from './Scaled'
import { TemplateArt, TemplateBack } from './TemplateArt'
import { Words, WordsContext, useWord, type Word } from './Words'
import './CardView.css'
import './templates.css'
import './backgrounds.css'

type Props = HTMLAttributes<HTMLDivElement> & {
  card: Card
  /** Các lớp trượt lệch nhau theo --px, --py */
  live?: boolean
  /** Danh sách dài: cuộn tới đâu mới tải hình tới đó */
  lazy?: boolean
  /** Màn tải QR: chưa có mã thì ô QR là lời mời bấm vào */
  askQr?: boolean
  /** Có thì sticker thành nút chọn và kéo được */
  editing?: { selected: number | null; lifted: boolean; onStickerKey: (id: number, e: KeyboardEvent) => void; word: string | null; onWord: (w: Word) => void; showWords: boolean }
}

/** Thẻ QR dùng chung cách kéo với sticker nên cần một id riêng */
export const QR_ID = -1

/** Vẽ thiệp trong khung 390x520 rồi co cho vừa ô chứa */
export function CardView({ card, editing, live, lazy, askQr, className = '', ...rest }: Props) {
  const { figure, slot, bg, darkText, freeQr } = lookOf(card)
  const box = figure?.box
  const faced = card.face?.on ? figure?.face : undefined
  const noLip = lipHidden(card)
  const front = noLip ? null : figure?.front
  const loading = lazy ? 'lazy' : undefined
  const picked = editing && card.stickers.find((s) => s.id === editing.selected)

  const farEffect = isFar(card.effect)

  const drawSticker = (s: Sticker, scale: number) => {
      if (s.kind === 'text') return <TextItem key={s.id} s={s} editing={editing} />
      const h = s.w * STICKERS[s.kind].ratio
      const style = { left: s.x - s.w / 2, top: s.y - h / 2, width: s.w, height: h, transform: `rotate(${s.r}deg)` }
      const alt = editing ? '' : STICKERS[s.kind].name
      const img = s.kind === 'photo'
        ? card.face && <PhotoCut shape={s.shape ?? 'circle'}><img src={card.face.src} alt={alt} draggable={false} /></PhotoCut>
        : <img loading={loading} src={stickerSrc(s.kind)} alt={alt} draggable={false} />
      if (!editing) return <div key={s.id} className="sticker" style={style}>{img}</div>
      // Sticker nhỏ vẫn có vùng chạm đủ 44px trên màn hình
      const pad = (side: number) => Math.min(0, (side - 44 / scale) / 2)
      return (
        <button
          key={s.id}
          type="button"
          data-sticker={s.id}
          className={`sticker${editing.selected === s.id ? ` is-selected${editing.lifted ? ' is-lifted' : ''}` : ''}`}
          style={style}
          aria-label={STICKERS[s.kind].name}
          aria-pressed={editing.selected === s.id}
          onKeyDown={(e) => editing.onStickerKey(s.id, e)}
        >
          <span className="sticker-hit" style={{ inset: `${pad(h)}px ${pad(s.w)}px` }} />
          {img}
        </button>
      )
    }

  return (
    <WordsContext.Provider value={{ words: card.words, edit: editing && { picked: editing.word, onPick: editing.onWord } }}>
    <Scaled w={CARD_W} h={CARD_H} className={`card${live ? ' is-live' : ''}${editing ? ' is-editing' : ''}${editing?.showWords ? ' shows-words' : ''} ${className}`} {...rest}>
      {(scale) => (
        <>
          <CardBackground bg={bg} loading={loading} />
          {!card.character && <TemplateBack id={card.template} />}
          {farEffect && <EffectLayer effect={card.effect} scale={scale} />}
          {card.stickers.filter((s) => s.back).map((s) => drawSticker(s, scale))}
          {figure && <img key={figure.body + 'body'} className="card-layer" loading={loading} src={faced?.body ?? figure.body} alt={figure.alt} style={box} draggable={false} />}
          {figure && card.face && faced && <Face key={figure.body + 'face'} figure={figure} src={card.face.src} />}
          {/* Hoa rơi bay dưới chữ của mẫu để không che mất dấu */}
          {!farEffect && <EffectLayer effect={card.effect} scale={scale} />}
          {!card.character && <TemplateArt id={card.template} sender={card.sender} darkText={darkText} noLip={noLip} />}
          {card.stickers.filter((s) => !s.back).map((s) => drawSticker(s, scale))}

          {slot && (
            <div
              key={figure?.body ?? 'slot'}
              data-sticker={freeQr && editing ? QR_ID : undefined}
              className={`qr-card${card.withQr ? '' : ' is-loc'}${freeQr && editing ? ' is-free' : ''}`}
              style={{
                top: slot.top,
                left: slot.left,
                ...(freeQr && card.qrAt && { left: card.qrAt.x - QR_BOX.w / 2, top: card.qrAt.y - QR_BOX.h / 2 }),
                borderColor: FRAMES[card.frame].color,
                transform: `rotate(${slot.angle}deg) scale(${(card.qrSize / 100) * (slot.scale ?? 1)})`,
              }}
            >
              {!card.withQr ? <Words as="b" k="loc" base="Lộc" max={12} /> : card.qr ? <QrCode text={card.qr} size={110} label="Mã QR nhận lì xì" /> : askQr ? <AskQr /> : <SampleQr />}
              {!slot.noCaption && <Caption text={card.caption} base={card.withQr ? CAPTION_QR : CAPTION_ONLY} />}
            </div>
          )}

          {figure && front && box && (figure.split ? (
            <>
              <div className="card-half" style={{ left: box.left - 22, top: box.top, width: box.width / 2, height: box.height }}>
                <img loading={loading} src={front} alt="" style={{ width: box.width, height: box.height }} draggable={false} />
              </div>
              <div className="card-half" style={{ left: box.left + box.width / 2 + 22, top: box.top, width: box.width / 2, height: box.height }}>
                <img loading={loading} src={front} alt="" style={{ width: box.width, height: box.height, marginLeft: -box.width / 2 }} draggable={false} />
              </div>
            </>
          ) : (
            <img className="card-layer" loading={loading} src={front} alt="" style={box} draggable={false} />
          ))}
          {picked && <SelectionFrame s={picked} scale={scale} />}
        </>
      )}
    </Scaled>
    </WordsContext.Provider>
  )
}

/** Mặt khách nằm trong khuôn của nhân vật, tóc và mũ vẫn đè lên trên */
function Face({ figure: { box, face }, src }: { figure: Figure; src: string }) {
  const [x, y, w] = face!.at
  const style = { left: box.left + x * box.width, top: box.top + y * box.height, width: w * box.width, height: w * box.width }
  return (
    <>
      <div className="card-layer face-mask" style={{ ...style, ...maskStyle(`url(${FACE_MASK})`) }}><img src={src} alt="Mặt người gửi" draggable={false} /></div>
      <img className="card-layer" src={face!.shade} alt="" style={style} draggable={false} />
    </>
  )
}

export function CardBackground({ bg, loading }: { bg: ReturnType<typeof lookOf>['bg']; loading?: 'lazy' }) {
  return bg.src ? <img className="card-bg" loading={loading} src={bg.src} alt="" draggable={false} /> : <div className={`card-bg ${bg.cls}`} />
}

/** Khung chọn ôm sát hình, có bốn góc để kéo phóng to. Nằm trên cùng để thẻ QR không che mất góc */
function SelectionFrame({ s, scale }: { s: Sticker; scale: number }) {
  const ref = useRef<HTMLDivElement>(null)
  const [text, setText] = useState({ w: 0, h: 0 })
  useLayoutEffect(() => {
    if (s.kind !== 'text') return
    const measure = () => {
      const el = ref.current?.parentElement?.querySelector<HTMLElement>(`[data-sticker="${s.id}"]`)
      if (el) setText((old) => (old.w === el.offsetWidth && old.h === el.offsetHeight ? old : { w: el.offsetWidth, h: el.offsetHeight }))
    }
    measure()
    let alive = true
    document.fonts?.ready.then(() => alive && measure())
    return () => { alive = false }
  }, [s])

  // Tâm và nửa cạnh của hình thật, tính theo bội số của s.w
  let geo = [0, 0, text.w / 2 / s.w, text.h / 2 / s.w]
  if (s.kind !== 'text') {
    const { ratio, trim: [l, t, r, b] } = STICKERS[s.kind]
    geo = [(l + r) / 2 - 0.5, ((t + b) / 2 - 0.5) * ratio, (r - l) / 2, ((b - t) / 2) * ratio]
  }
  const [ox, oy, hx, hy] = geo.map((v) => v * s.w)
  const pad = 5
  // Hình bé quá thì nới khung, để giữa bốn góc vẫn còn chỗ nắm mà kéo đi
  const w = Math.max(hx * 2 + pad * 2, 44 / scale)
  const h = Math.max(hy * 2 + pad * 2, 44 / scale)
  return (
    <div
      ref={ref}
      className="sel"
      data-geo={geo.join(',')}
      style={{ left: s.x - w / 2, top: s.y - h / 2, width: w, height: h, borderWidth: 2 / scale, transform: `rotate(${s.r}deg) translate(${ox}px, ${oy}px)` }}
    >
      {[[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, y]) => (
        <i
          key={`${x}${y}`}
          data-corner={`${x},${y}`}
          style={{ left: x < 0 ? 0 : '100%', top: y < 0 ? 0 : '100%', transform: `translate(-50%, -50%) scale(${1 / scale}) translate(${x * 5}px, ${y * 5}px)`, cursor: x * y > 0 ? 'nwse-resize' : 'nesw-resize' }}
        />
      ))}
    </div>
  )
}

function TextItem({ s, editing }: { s: Sticker; editing: Props['editing'] }) {
  const { fill, edge } = TEXT_COLORS[s.color ?? 'red']
  const size = textSize(s.w)
  const e = Math.max(1, size * 0.07)
  // Viền chữ bằng bóng để trình duyệt nào cũng hiện giống nhau
  const ring = Array.from({ length: 12 }, (_, i) => `${(Math.cos((i * Math.PI) / 6) * e).toFixed(2)}px ${(Math.sin((i * Math.PI) / 6) * e).toFixed(2)}px 0 ${edge}`)
  const props = {
    className: `sticker words${editing?.selected === s.id ? ` is-selected${editing.lifted ? ' is-lifted' : ''}` : ''}`,
    style: {
      left: s.x,
      top: s.y,
      font: TEXT_FONTS[s.font ?? 'phudu'].css.replace('SIZE', `${size}px/1.22`),
      color: fill,
      textShadow: [...ring, `0 ${e * 2}px ${e * 3}px rgb(20 4 2 / 35%)`].join(', '),
      transform: `translate(-50%, -50%) rotate(${s.r}deg)`,
    },
    children: <span>{s.text || (editing ? 'Chữ của bạn' : '')}</span>,
  }
  return editing ? (
    <button type="button" data-sticker={s.id} aria-label={`Chữ ${s.text ?? ''}`} aria-pressed={editing.selected === s.id} onKeyDown={(ev) => editing.onStickerKey(s.id, ev)} {...props} />
  ) : <div {...props} />
}

/** Chữ dài thì tự nhỏ lại cho vừa khung */
function Caption({ text, base }: { text: string; base: string }) {
  const attrs = useWord({ k: 'caption', base, text, max: CAPTION_MAX })
  const ref = useRef<HTMLSpanElement>(null)
  useLayoutEffect(() => {
    const el = ref.current!
    const fit = () => {
      el.style.fontSize = ''
      el.style.fontSize = `${Math.min(13, (13 * 118) / Math.max(1, el.offsetWidth))}px`
    }
    fit()
    // Font tải xong thì bề rộng chữ đổi, đo lại
    let alive = true
    document.fonts?.ready.then(() => alive && fit())
    return () => { alive = false }
  }, [text])
  return <span ref={ref} {...attrs}>{text}</span>
}

function AskQr() {
  return (
    <i className="ask-qr">
      <svg width="38" height="38" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M12 3v18M3 12h18" /></svg>
      QR của bạn
    </i>
  )
}

/** Mã minh hoạ khi khách chưa tải mã lên */
function SampleQr() {
  return (
    <svg viewBox="4 4 92 92" width="110" height="110" role="img" aria-label="Mã QR minh hoạ, không quét được">
      <path d="M4 4h28v28H4zM68 4h28v28H68zM4 68h28v28H4z" fill="#1a1a1a" />
      <path d="M9 9h18v18H9zM73 9h18v18H73zM9 73h18v18H9z" fill="#fff" />
      <path d="M14 14h8v8h-8zM78 14h8v8h-8zM14 78h8v8h-8zM40 6h8v8h-8zM50 18h8v16h-8zM40 40h16v8H40zM6 42h10v10H6zM24 48h8v8h-8zM68 40h8v16h-8zM82 50h10v10H82zM42 62h8v18h-8zM56 70h20v8H56zM72 82h14v8H72zM52 86h8v8h-8z" fill="#1a1a1a" />
    </svg>
  )
}
