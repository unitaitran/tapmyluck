import { useRef, useState, type ChangeEvent } from 'react'
import { addQr, setWithQr, type Card } from '../card/data'
import { CardView } from '../card/CardView'
import { Screen } from '../components'
import { readQr } from '../lib/readQr'
import { useBackClose } from '../lib/useBackClose'
import { useParallax } from '../motion/useParallax'
import { navigate } from '../router'
import './QrUpload.css'

const ERRORS = {
  'not-image': 'Không mở được ảnh này. Bạn thử ảnh khác nhé.',
  'not-found': 'Không đọc được mã trong ảnh. Bạn chụp lại cho rõ và thấy trọn mã nhé.',
  'not-payment': 'Đây không phải mã nhận tiền. Bạn mở app ngân hàng, vào phần mã QR nhận tiền rồi chụp lại nhé.',
}

export function QrUpload({ card, setCard }: { card: Card; setCard: (update: (c: Card) => Card) => void }) {
  const input = useRef<HTMLInputElement>(null)
  const [busy, setBusy] = useState(false)
  const [big, setBig] = useState(false)
  useBackClose(big, () => setBig(false))
  const [error, setError] = useState('')
  const room = useParallax<HTMLSpanElement>()
  const choose = () => input.current!.click()

  const onFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    // Xoá để chọn lại đúng ảnh cũ vẫn chạy
    e.target.value = ''
    if (!file) return
    setBusy(true)
    setError('')
    const res = await readQr(file).catch(() => ({ ok: false, reason: 'not-image' }) as const)
    setBusy(false)
    if (res.ok) setCard((c) => addQr(c, res.text))
    else setError(ERRORS[res.reason])
  }

  const done = !!card.qr
  // Đúng mẫu khách vừa chọn, có mã của khách ngay trên đó
  const preview: Card = { ...addQr(card, card.qr ?? ''), qr: card.qr }
  return (
    <>
    <Screen
      className="upload"
      photo="/img/day2.webp"
      back="/mau"
      step="Bước 1/3"
      visual={
        <button type="button" className="upload-card" aria-label={done ? 'Xem thiệp to để quét thử' : 'Chọn ảnh QR'} onClick={done ? () => setBig(true) : choose} disabled={busy}>
          <span ref={room} className="is-shared"><span key={card.qr ?? 'none'} className={done ? 'is-done' : ''}><CardView card={preview} live askQr className="tilt" /></span></span>
        </button>
      }
    >
      <h1>{done ? 'Nhận được mã rồi!' : 'Tải QR của bạn lên'}</h1>
      {done && <p>Chạm vào thiệp để quét thử</p>}
      <div role="status">{error && <p className="alert">{error}</p>}</div>
      <input ref={input} type="file" accept="image/*" hidden onChange={onFile} />
      {done ? (
        <>
          <button
            type="button"
            className="btn btn-main"
            disabled={busy}
            onClick={() => {
              setCard((c) => addQr(c, c.qr!))
              navigate('/trang-tri')
            }}
          >
            Tiếp: trang trí
          </button>
          <button type="button" className="text-link" onClick={choose} disabled={busy}>{busy ? 'Đang đọc mã' : 'Chọn ảnh khác'}</button>
        </>
      ) : (
        <>
          <button type="button" className="btn btn-main shine" onClick={choose} disabled={busy}>{busy ? 'Đang đọc mã' : 'Chọn ảnh QR'}</button>
          <button
            type="button"
            className="text-link"
            onClick={() => {
              setCard((c) => setWithQr(c, false))
              navigate('/trang-tri')
            }}
          >
            Bỏ qua, chỉ gửi lời chúc
          </button>
        </>
      )}
    </Screen>
    {big && (
      <div className="upload-big" role="dialog" aria-label="Quét thử mã" onClick={() => setBig(false)}>
        <div><CardView card={{ ...preview, effect: 'none' }} /></div>
        <button type="button" className="btn btn-main" autoFocus>Xong</button>
      </div>
    )}
    </>
  )
}
