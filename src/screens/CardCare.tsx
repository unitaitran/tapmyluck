import { useState } from 'react'
import { deleteCard, reportCard, type Reason } from '../lib/cardLink'
import { Link } from '../router'
import { Sheet } from './Sheet'

const REASONS: [Reason, string][] = [
  ['anh', 'Dùng ảnh người khác khi chưa xin phép'],
  ['lua', 'Lừa đảo hoặc giả làm người khác'],
  ['xau', 'Lời lẽ xấu, trêu chọc ác ý'],
]
const FAILED = 'Chưa gửi được. Bạn kiểm tra mạng rồi bấm lại nhé.'

/** Người gửi xoá thiệp của mình */
export function DeleteCard({ id, onDeleted }: { id: string; onDeleted: () => void }) {
  const [open, setOpen] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const go = async () => {
    setBusy(true)
    setError('')
    if (await deleteCard(id)) {
      setOpen(false)
      onDeleted()
    } else setError(FAILED)
    setBusy(false)
  }
  return (
    <>
      <button type="button" className="text-link" onClick={() => setOpen(true)}>Xoá thiệp này</button>
      {open && (
        <Sheet title="Xoá thiệp này?" onClose={() => setOpen(false)}>
          <p>Link và mã trên ảnh story sẽ không mở được nữa. Xoá rồi không lấy lại được.</p>
          <div role="status">{error && <p className="alert">{error}</p>}</div>
          <button type="button" className="btn btn-main" onClick={go} disabled={busy}>{busy ? 'Đang xoá' : 'Xoá thiệp'}</button>
          <button type="button" className="btn btn-line" onClick={() => setOpen(false)}>Giữ lại</button>
        </Sheet>
      )}
    </>
  )
}

/** Người nhận báo thiệp xấu */
export function ReportCard({ id }: { id: string }) {
  const [open, setOpen] = useState(false)
  const [reason, setReason] = useState<Reason | null>(null)
  const [step, setStep] = useState<'ask' | 'busy' | 'done' | 'failed'>('ask')
  const send = async () => {
    if (!reason) return
    setStep('busy')
    setStep((await reportCard(id, location.hash.slice(1), reason)) ? 'done' : 'failed')
  }
  return (
    <>
      <div className="care-row">
        <button type="button" className="text-link" onClick={() => setOpen(true)}>Báo xấu</button>
        <Link to="/rieng-tu" className="text-link">Riêng tư</Link>
      </div>
      {open && (
        <Sheet title={step === 'done' ? 'Đã nhận báo xấu' : 'Thiệp này có vấn đề gì?'} onClose={() => setOpen(false)}>
          {step === 'done' ? (
            <>
              <p>Cảm ơn bạn. Người làm web sẽ xem, thiệp vi phạm sẽ bị xoá.</p>
              <button type="button" className="btn btn-main" onClick={() => setOpen(false)}>Đóng</button>
            </>
          ) : (
            <>
              <fieldset>
                {REASONS.map(([value, text]) => (
                  <label key={value}><input type="radio" name="reason" checked={reason === value} onChange={() => setReason(value)} />{text}</label>
                ))}
              </fieldset>
              <p className="sheet-note">Khi bạn báo, người làm web sẽ mở được thiệp này để xem. Tên bạn không được gửi đi.</p>
              <div role="status">{step === 'failed' && <p className="alert">{FAILED}</p>}</div>
              <button type="button" className="btn btn-main" onClick={send} disabled={!reason || step === 'busy'}>{step === 'busy' ? 'Đang gửi' : 'Gửi báo xấu'}</button>
              <button type="button" className="btn btn-line" onClick={() => setOpen(false)}>Thôi</button>
            </>
          )}
        </Sheet>
      )}
    </>
  )
}

export function Deleted() {
  return (
    <main className="bag-error">
      <h1>Đã xoá thiệp</h1>
      <p>Link cũ không mở được nữa. Ảnh story bạn đã đăng thì bạn tự gỡ nhé.</p>
      <Link to="/mau" className="btn btn-main">Làm thiệp khác</Link>
      <Link to="/" className="btn btn-line">Về trang đầu</Link>
    </main>
  )
}
