import { useEffect, useRef, useState } from 'react'
import { CardView } from '../card/CardView'
import type { Card } from '../card/data'
import { Screen } from '../components'
import { Petals } from '../motion/Petals'
import { useParallax } from '../motion/useParallax'
import type { SentLink } from '../lib/cardLink'
import { DeleteCard, Deleted } from './CardCare'
import { IN_APP, copy, isIphone } from '../lib/phone'
import { artOf } from '../lib/art'
import { useBackClose } from '../lib/useBackClose'
import { drawStory } from '../lib/story'
import { cleanName } from '../../shared/name'
import { SendGif } from './SendGif'
import './Share.css'

export function Share({ card, link: { url: link, id } }: { card: Card; link: SentLink }) {
  const [image, setImage] = useState<string | null>(null)
  const [failed, setFailed] = useState(false)
  const [copied, setCopied] = useState<'yes' | 'no' | null>(null)
  /** Mở ảnh story to: xem cho rõ, hoặc nhấn giữ để lưu */
  const [big, setBig] = useState<'view' | 'hold' | null>(null)
  const [sending, setSending] = useState(false)
  const [deleted, setDeleted] = useState(false)
  useBackClose(!!big, () => setBig(null))
  const room = useParallax<HTMLDivElement>()
  const file = useRef<File | null>(null)
  const sender = cleanName(card.sender)

  useEffect(() => {
    let alive = true
    drawStory(link, sender, card.template)
      .then((canvas) => {
        if (!alive) return
        // Ảnh dạng data thì nhấn giữ để lưu được trong trình duyệt của app
        setImage(canvas.toDataURL('image/jpeg', 0.92))
        canvas.toBlob((b) => { if (b) file.current = new File([b], 'tapmyluck-story.jpg', { type: 'image/jpeg' }) }, 'image/jpeg', 0.92)
      })
      .catch(() => alive && setFailed(true))
    return () => { alive = false }
  }, [link, sender, card.template])

  useEffect(() => {
    if (!copied) return
    const t = setTimeout(() => setCopied(null), 2500)
    return () => clearTimeout(t)
  }, [copied])

  const save = async () => {
    if (!image) return
    const iphone = isIphone()
    if (iphone && file.current && navigator.canShare?.({ files: [file.current] })) {
      try {
        await navigator.share({ files: [file.current] })
      } catch (e) {
        if ((e as Error).name !== 'AbortError') setBig('hold')
      }
      return
    }
    if (iphone) return setBig('hold')
    const a = document.createElement('a')
    a.href = image
    a.download = 'tapmyluck-story.jpg'
    a.click()
  }

  if (deleted) return <Deleted />
  return (
    <>
      <Screen
        className="share"
        photo="/img/day3.webp"
        back="/loi-chuc"
        step="Bước 3/3"
        visual={
          <>
            <Petals count={8} burst />
            <h1>Lì xì xong rồi!</h1>
            <div ref={room} className="share-card is-shared"><CardView card={card} live className="tilt" /></div>
          </>
        }
      >
        {card.wish.trim() && <p className="share-wish">“{card.wish.trim()}”</p>}
        <div className="share-link">{link.replace(/^https?:\/\//, '')}</div>
        <button type="button" className="btn btn-main" onClick={async () => setCopied((await copy(link)) ? 'yes' : 'no')}>
          <span role="status">{copied === 'yes' ? 'Đã sao chép' : copied === 'no' ? 'Nhấn giữ link để chép' : 'Sao chép link'}</span>
        </button>
        <div className="share-row">
          <button type="button" className="share-tile" onClick={() => setSending(true)}>
            <span><img src={artOf('og', card.template)} alt="" /><i>GIF</i></span>
            Gửi ảnh động
          </button>
          <button type="button" className="share-tile" onClick={() => setBig(IN_APP.test(navigator.userAgent) ? 'hold' : 'view')} disabled={!image}>
            <span>{image && <img src={image} alt="" />}</span>
            Ảnh đăng story
          </button>
        </div>
        {failed && <p className="share-note">Chưa tạo được ảnh, bạn tải lại trang nhé. Link vẫn dùng được.</p>}
        <DeleteCard id={id} onDeleted={() => setDeleted(true)} />
      </Screen>
      {big && image && (
        <div className="share-hold" role="dialog" aria-modal="true" aria-label="Ảnh đăng story" onKeyDown={(e) => e.key === 'Escape' && setBig(null)}>
          <p>{big === 'hold' ? 'Nhấn giữ vào ảnh rồi chọn Lưu ảnh' : 'Đăng story cho cả nhà xin lộc'}</p>
          <img src={image} alt="Ảnh story" />
          {big === 'view' && <button type="button" className="btn btn-main" autoFocus onClick={save}>Lưu ảnh</button>}
          <button type="button" className="btn share-close" onClick={() => setBig(null)}>Xong</button>
        </div>
      )}
      {sending && <SendGif template={card.template} link={link} onClose={() => setSending(false)} />}
    </>
  )
}
