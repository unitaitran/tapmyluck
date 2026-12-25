import { useEffect, useState } from 'react'
import type { Card } from '../card/data'
import { IN_APP, copy, isIphone } from '../lib/phone'
import { useBackClose } from '../lib/useBackClose'

const NAME = 'bao-loc.gif'
/** Ảnh vừa làm xong, mở lại thì khỏi làm lại */
let made: { card: Card; link: string; blob: Blob } | null = null

/** Gửi ảnh động cho bạn bè: chép link sẵn, rồi mở bảng chia sẻ của máy. Máy không có thì lưu ảnh về */
export function SendGif({ card, link, still, onClose }: { card: Card; link: string; still: string | null; onClose: () => void }) {
  const [file, setFile] = useState<File | null>(null)
  const [src, setSrc] = useState<string>()
  const [part, setPart] = useState(0)
  const [failed, setFailed] = useState(false)
  const [turn, setTurn] = useState(0)
  const [copied, setCopied] = useState<boolean | null>(null)
  const [hold, setHold] = useState(IN_APP.test(navigator.userAgent))
  useBackClose(true, onClose)

  // Lớp này mở ra từ một lần bấm nên trình duyệt vẫn cho chép
  useEffect(() => { copy(link).then(setCopied) }, [link])

  useEffect(() => {
    const stop = new AbortController()
    const make = async () => {
      if (made?.card !== card || made.link !== link) {
        const { makeGif } = await import('../lib/gif')
        made = { card, link, blob: await makeGif(card, link, (p) => !stop.signal.aborted && setPart(p), stop.signal) }
      }
      const { blob } = made
      // Dạng data thì nhấn giữ để lưu được trong trình duyệt của app
      const reader = new FileReader()
      reader.onload = () => {
        if (stop.signal.aborted) return
        setSrc(reader.result as string)
        setFile(new File([blob], NAME, { type: 'image/gif' }))
      }
      reader.readAsDataURL(blob)
    }
    make().catch(() => { if (!stop.signal.aborted) setFailed(true) })
    return () => stop.abort()
  }, [card, link, turn])

  // Máy tính cũng có bảng chia sẻ nhưng không có Messenger hay Zalo, tải về rồi kéo vào chat tiện hơn
  const canShare = !!file && matchMedia('(pointer: coarse)').matches && !!navigator.canShare?.({ files: [file] })

  const send = async () => {
    if (!file || !src) return
    if (canShare) {
      try {
        // Chỉ gửi mình ảnh: kèm chữ thì nhiều app bỏ mất ảnh
        await navigator.share({ files: [file] })
      } catch (e) {
        if ((e as Error).name !== 'AbortError') setHold(true)
      }
      return
    }
    if (isIphone()) return setHold(true)
    const a = document.createElement('a')
    a.href = src
    a.download = NAME
    a.click()
  }

  return (
    <div className="share-hold" role="dialog" aria-modal="true" aria-label="Gửi ảnh động" onKeyDown={(e) => e.key === 'Escape' && onClose()}>
      <p>{hold && file ? 'Nhấn giữ vào ảnh để lưu, rồi gửi cho bạn bè' : 'Gửi ảnh này cho bạn bè'}</p>
      <div className="share-gif">
        {src ? <img src={src} alt="Ảnh động lì xì của bạn" /> : still && <img src={still} alt="" className="is-waiting" />}
      </div>
      <button type="button" className="share-again" onClick={async () => setCopied(await copy(link))}>
        <span role="status">{copied === false ? 'Chưa chép được link, bấm để chép lại' : 'Link đã chép sẵn. Gửi ảnh xong thì dán link vào'}</span>
      </button>
      {failed ? (
        <button type="button" className="btn btn-main" onClick={() => { setFailed(false); setPart(0); setTurn(turn + 1) }}>Chưa làm được, thử lại</button>
      ) : (!hold || !file) && (
        <button type="button" className="btn btn-main" disabled={!file} autoFocus onClick={send}>{!file ? `Đang làm ${Math.round(part * 100)}%` : canShare ? 'Gửi' : 'Lưu ảnh động'}</button>
      )}
      <button type="button" className="btn share-close" onClick={onClose}>Xong</button>
    </div>
  )
}
