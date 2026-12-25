import { useState } from 'react'
import { WISH_MAX, type Card } from '../card/data'
import { CardView } from '../card/CardView'
import { Screen } from '../components'
import { createLink } from '../lib/cardLink'
import { useParallax } from '../motion/useParallax'
import { Link, navigate } from '../router'
import { NAME_MAX } from '../../shared/name'
import './Wish.css'

export function Wish({ card, setCard }: { card: Card; setCard: (update: (c: Card) => Card) => void }) {
  const room = useParallax<HTMLDivElement>()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const patch = (p: Partial<Card>) => setCard((c) => ({ ...c, ...p }))

  const finish = async () => {
    setBusy(true)
    setError('')
    try {
      await createLink(card)
      navigate('/xong')
    } catch {
      setError('Chưa tạo được link. Bạn kiểm tra mạng rồi bấm lại nhé.')
      setBusy(false)
    }
  }

  return (
    <Screen
      className="wish"
      photo="/img/day2.webp"
      back="/trang-tri"
      step="Bước 2/3"
      visual={<div ref={room} className="wish-card is-shared"><CardView card={card} live className="tilt" /></div>}
    >
      <label className="field">
        Tên của bạn
        <input type="text" maxLength={NAME_MAX} autoComplete="given-name" placeholder="Ví dụ: Minh" value={card.sender} onChange={(e) => patch({ sender: e.target.value })} />
      </label>
      <label className="field">
        Lời chúc
        <textarea maxLength={WISH_MAX} value={card.wish} onChange={(e) => patch({ wish: e.target.value })} />
      </label>
      <div role="status">{error && <p className="alert">{error}</p>}</div>
      <button type="button" className="btn btn-main" onClick={finish} disabled={busy}>{busy ? 'Đang gói thiệp' : 'Xong, lấy link'}</button>
      {card.withQr && <Link to="/qr" className="text-link">Chỉnh lại mã QR</Link>}
    </Screen>
  )
}
