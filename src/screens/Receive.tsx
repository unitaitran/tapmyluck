import { useEffect, useState } from 'react'
import { FACE_MASK, lookOf, stickerSrc, type Card } from '../card/data'
import { SCENES } from '../card/scenes'
import { CardView } from '../card/CardView'
import { Scaled } from '../card/Scaled'
import { Screen } from '../components'
import { isMine, openLink, type Address } from '../lib/cardLink'
import { BagScene, SceneBack } from '../motion/BagScene'
import { Petals } from '../motion/Petals'
import { calmMotion, useParallax } from '../motion/useParallax'
import { hushWhenHidden, playOpening, setSound, soundOn, stopSound } from '../motion/sound'
import { Link, transition } from '../router'
import { DeleteCard, Deleted, ReportCard } from './CardCare'
import './Receive.css'

const ERRORS = {
  gone: ['Lì xì này không còn nữa', 'Người gửi đã xoá, lì xì hết hạn sau Tết, hoặc link bị sai. Bạn hỏi lại người gửi nhé.'],
  'bad-link': ['Link bị thiếu rồi', 'Có thể lúc sao chép bị sót phần cuối. Bạn nhờ người gửi chép lại cả link nhé.'],
  network: ['Mạng đang chập chờn', 'Bạn kiểm tra mạng rồi mở lại nhé.'],
}

type State = { step: 'loading' } | { step: 'deleted' } | { step: 'error'; reason: keyof typeof ERRORS } | { step: 'closed' | 'opening' | 'open'; card: Card }

function preload(card: Card) {
  const { figure, bg } = lookOf(card)
  for (const src of [bg.src, figure?.body, figure?.front, ...(card.face?.on && figure?.face ? [FACE_MASK, figure.face.body, figure.face.shade] : []), ...card.stickers.map((s) => s.kind !== 'text' && s.kind !== 'photo' && stickerSrc(s.kind))]) if (src) new Image().src = src
}

export function Receive({ address }: { address: Address }) {
  const { id } = address
  const [state, setState] = useState<State>({ step: 'loading' })
  const room = useParallax<HTMLDivElement>()

  useEffect(() => {
    let alive = true
    openLink(address).then((res) => {
      if (!alive) return
      if (!res.ok) return setState({ step: 'error', reason: res.reason })
      preload(res.card)
      setState({ step: 'closed', card: res.card })
    })
    return () => { alive = false }
  }, [address])

  // Rời trang thì im, chuyển app thì tạm im
  useEffect(() => {
    document.addEventListener('visibilitychange', hushWhenHidden)
    return () => {
      document.removeEventListener('visibilitychange', hushWhenHidden)
      stopSound()
    }
  }, [])

  useEffect(() => {
    if (state.step !== 'opening') return
    const t = setTimeout(() => transition(() => setState({ step: 'open', card: state.card })), calmMotion() ? 0 : 1900)
    return () => clearTimeout(t)
  }, [state])

  if (state.step === 'error') {
    const [title, text] = ERRORS[state.reason]
    return (
      <main className="bag-error">
        <h1>{title}</h1>
        <p>{text}</p>
        {state.reason === 'network' && <button type="button" className="btn btn-main" onClick={() => location.reload()}>Mở lại</button>}
        <Link to="/mau" className={state.reason === 'network' ? 'btn btn-line' : 'btn btn-main'}>Làm lì xì của tôi</Link>
      </main>
    )
  }

  if (state.step === 'deleted') return <Deleted />

  if (state.step === 'open') {
    const { card } = state
    const scene = SCENES[card.template]
    return (
      <Screen
        className={`opened${scene.light ? ' is-light' : ''}`}
        backdrop={<SceneBack scene={scene} />}
        visual={
          <>
            <Petals count={14} burst />
            <h1>Chúc mừng năm mới!</h1>
            <OpenedCard card={card} />
            <SoundButton />
          </>
        }
      >
        {card.withQr && card.qr && <p className="opened-hint">
            {matchMedia('(pointer: coarse)').matches ? 'Chụp màn hình rồi chọn ảnh trong app ngân hàng' : 'Mở app ngân hàng trên điện thoại rồi quét mã'}
          </p>}
        {card.wish && <p className="opened-wish">“{card.wish.split(/(\s+)/).map((w, i) => <span key={i} style={{ animationDelay: `${0.5 + i * 0.045}s` }}>{w}</span>)}”</p>}
        {card.sender && <p className="opened-from">{card.sender}</p>}
        <Link to="/mau" className="btn btn-main shine">Làm lì xì của tôi</Link>
        {isMine(id) ? <DeleteCard id={id} onDeleted={() => { stopSound(); setState({ step: 'deleted' }) }} /> : <ReportCard address={address} />}
      </Screen>
    )
  }

  if (state.step === 'loading') return <main className="bag is-light is-loading"><h1>Đang mang bao tới</h1></main>

  const scene = SCENES[state.card.template]
  const name = state.card.sender
  const open = () => {
    if (state.step !== 'closed') return
    playOpening(calmMotion())
    setState({ step: 'opening', card: state.card })
  }
  return (
    <main className={`bag is-${state.step}${scene.light ? ' is-light' : ''}${name.length > 10 ? ' has-long-name' : ''}`}>
      <SceneBack scene={scene} />
      <SoundButton />
      <h1>{name.length > 10 ? <>{name}<br />gửi bạn một bao lộc</> : <>{name || 'Có người'} gửi bạn<br />một bao lộc</>}</h1>
      {scene.effect === 'petals' && <Petals className="bag-petals" count={16} />}
      <Scaled w={390} h={744} className="bag-scene">
        {(scale) => (
          <BagScene scene={scene} room={room} onOpen={open} scale={scale}>
            <CardView card={state.card} className="is-shared" />
          </BagScene>
        )}
      </Scaled>
      <div className="bag-action">
        <button type="button" className="btn btn-main shine" disabled={state.step !== 'closed'} onClick={open}>
          Bóc bao
        </button>
      </div>
    </main>
  )
}

function SoundButton() {
  const [on, setOn] = useState(soundOn)
  return (
    <button type="button" className="sound" aria-label="Âm thanh" aria-pressed={on} onClick={() => { setSound(!on); setOn(!on) }}>
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z" fill="currentColor" />
        <path d={on ? 'M15.5 9a4.2 4.2 0 0 1 0 6M18 6.5a7.8 7.8 0 0 1 0 11' : 'M16 9.5l5 5M21 9.5l-5 5'} />
      </svg>
    </button>
  )
}

function OpenedCard({ card }: { card: Card }) {
  const room = useParallax<HTMLDivElement>()
  return (
    <div ref={room} className="opened-card is-shared">
      <CardView card={card} live className="tilt" />
    </div>
  )
}
