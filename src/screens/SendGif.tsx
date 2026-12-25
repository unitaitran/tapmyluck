import { useEffect, useState } from 'react'
import { artOf } from '../lib/art'
import { IN_APP, copy, isIphone } from '../lib/phone'
import { useBackClose } from '../lib/useBackClose'

const NAME = 'bao-loc.gif'

/** Gửi ảnh động cho bạn bè: chép link sẵn, rồi mở bảng chia sẻ của máy. Máy không có thì lưu ảnh về */
export function SendGif({ template, link, onClose }: { template: string; link: string; onClose: () => void }) {
  const [file, setFile] = useState<File | null>(null)
  const [src, setSrc] = useState<string>()
  const [failed, setFailed] = useState(false)
  const [turn, setTurn] = useState(0)
  const [copied, setCopied] = useState<boolean | null>(null)
  const [hold, setHold] = useState(IN_APP.test(navigator.userAgent))
  const url = artOf('gif', template)
  useBackClose(true, onClose)

  // Lớp này mở ra từ một lần bấm nên trình duyệt vẫn cho chép
  useEffect(() => { copy(link).then(setCopied) }, [link])

  useEffect(() => {
    const stop = new AbortController()
    let made = ''
    fetch(url, { signal: stop.signal })
      .then((r) => (r.ok ? r.blob() : Promise.reject(new Error(String(r.status)))))
      .then((b) => {
        setFile(new File([b], NAME, { type: 'image/gif' }))
        made = URL.createObjectURL(b)
        setSrc(made)
      })
      .catch(() => { if (!stop.signal.aborted) setFailed(true) })
    return () => {
      stop.abort()
      if (made) URL.revokeObjectURL(made)
    }
  }, [url, turn])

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
      <p>{hold ? 'Nhấn giữ vào ảnh để lưu, rồi gửi cho bạn bè' : 'Gửi ảnh này cho bạn bè'}</p>
      <div className="share-gif">
        {/* Trong app thì nhấn giữ chỉ lưu được ảnh có địa chỉ thật */}
        {src ? <img src={hold ? url : src} alt="Ảnh động bao lì xì" /> : <img src={artOf('og', template)} alt="" className="is-waiting" />}
      </div>
      <button type="button" className="share-again" onClick={async () => setCopied(await copy(link))}>
        <span role="status">{copied === false ? 'Chưa chép được link, bấm để chép lại' : 'Link đã chép sẵn. Gửi ảnh xong thì dán link vào'}</span>
      </button>
      {failed ? (
        <button type="button" className="btn btn-main" onClick={() => { setFailed(false); setTurn(turn + 1) }}>Mạng yếu, thử lại</button>
      ) : !hold && (
        <button type="button" className="btn btn-main" disabled={!file} autoFocus onClick={send}>{!file ? 'Đang tải' : canShare ? 'Gửi' : 'Lưu ảnh động'}</button>
      )}
      <button type="button" className="btn share-close" onClick={onClose}>Xong</button>
    </div>
  )
}
