import type { TemplateId } from './data'

const COUPLET = [
  ['Tân', 'niên', 'hạnh', 'phúc', 'bình', 'an', 'tiến'],
  ['Xuân', 'nhật', 'vinh', 'hoa', 'phú', 'quý', 'lai'],
]

/** Phần nằm dưới nhân vật và dưới các hình ở lớp sau */
export function TemplateBack({ id }: { id: TemplateId }) {
  if (id === 'T10') return <div className="t10-stamp"><div /></div>
  if (id === 'T11') return <div className="t11-paper" />
  if (id === 'T12') return <div className="t12-paper" />
  if (id === 'T14') return <div className="t14-plate" />
  return null
}

const CHAT = [['Ê', 0], ['Gì á', 1], ['Năm mới rồi đó', 0], ['Rồi sao', 1], ['Cho xin tí lộc nè', 0]] as const

/** Chữ và khung riêng của từng mẫu, nằm trên nhân vật và dưới sticker */
export function TemplateArt({ id, sender, darkText, noLip }: { id: TemplateId; sender: string; darkText: boolean; noLip?: boolean }) {
  const ink = darkText ? '#A30F16' : '#FBF1DF'
  switch (id) {
    case 'T0':
      return null
    case 'T1':
      return <h2 className="t1-banner">Xin chút lộc xuân!</h2>
    case 'T2':
      return (
        <>
          {COUPLET.map((words, i) => (
            <div key={i} className="t2-scroll" style={{ left: i ? 288 : 22 }}>
              {words.map((w) => <span key={w}>{w}</span>)}
            </div>
          ))}
          <div className="t2-diamond" />
          <h2 className="t2-loc">Lộc</h2>
          <p className="t2-from">{sender || 'Nhà mình'}<br />kính chúc Tết Đinh Mùi</p>
        </>
      )
    case 'T3':
      return (
        <>
          <h2 className="t3-title">Xuân<br />Đinh<br />Mùi</h2>
          <div className="t3-seal">Lộc</div>
          <p className="t3-text">Chúc cả nhà một năm đủ đầy</p>
        </>
      )
    case 'T4':
      return (
        <>
          <h2 className="t4-title">An khang thịnh vượng</h2>
          <p className="t4-text">Kính chúc Tết Đinh Mùi 2027</p>
        </>
      )
    case 'T5':
      return (
        <>
          <h2 className="t5-title" style={{ color: ink }}>Giao thừa<br />an lành</h2>
          <img className="t5-env" src="/img/envl.webp" alt="" draggable={false} />
          {!noLip && <img className="t5-lip" src="/img/wlip.webp" alt="" draggable={false} />}
          <p className="t5-text" style={{ color: ink }}>Năm mới bình an,<br />nhà mình nhé!</p>
        </>
      )
    case 'T6':
      return <h2 className="t6-title" style={{ color: ink }}>Xin tí lộc nè!</h2>
    case 'T7':
      return <h2 className="puff t7-title">Trăng tròn lộc đầy</h2>
    case 'T8':
      return <h2 className="puff t8-title">Lộc tới tới tới!</h2>
    case 'T9':
      return <h2 className="puff t9-title">Khai xuân!</h2>
    case 'T10':
      return (
        <>
          <p className="t10-post">Bưu chính<br /><b>Lộc Lá</b></p>
          <svg className="t10-mark" viewBox="0 0 150 80" width="150" height="80" fill="none" stroke="#8e0f16" strokeWidth="2" aria-hidden="true">
            <circle cx="40" cy="40" r="34" /><circle cx="40" cy="40" r="25" />
            <path d="M76 22q9-6 18 0t18 0 18 0 18 0M76 34q9-6 18 0t18 0 18 0 18 0M76 46q9-6 18 0t18 0 18 0 18 0M76 58q9-6 18 0t18 0 18 0 18 0" />
            <text x="40" y="38" textAnchor="middle" fill="#8e0f16" stroke="none" fontFamily="Phudu" fontWeight="800" fontSize="13">6.2</text>
            <text x="40" y="51" textAnchor="middle" fill="#8e0f16" stroke="none" fontFamily="Phudu" fontWeight="800" fontSize="11">2027</text>
          </svg>
        </>
      )
    case 'T11':
      return (
        <div className="t11-sheet">
          <div className="t11-head">Tháng Giêng</div>
          <b>1</b>
          <strong>Mùng Một Tết</strong>
          <span>Thứ Bảy, 6 tháng 2 năm 2027</span>
        </div>
      )
    case 'T12':
      return (
        <div className="t12-ticket">
          <h2>Phiếu nhận lộc</h2>
          <p>Năm Đinh Mùi 2027</p>
          <dl>
            <dt>Người nhận</dt><dd>{sender || 'Nhà mình'}</dd>
            <dt>Người phát</dt><dd>Bạn chứ ai</dd>
            <dt>Số lượng</dt><dd>Tuỳ tâm</dd>
          </dl>
          <div className="t12-seal">Đã<br />duyệt</div>
          <small>Có giá trị<br />hết tháng Giêng</small>
        </div>
      )
    case 'T13':
      return (
        <div className="t13-chat">
          <div className="t13-top"><img src="/img/plush.webp" alt="" draggable={false} /><b>{sender || 'Bạn thân'}</b></div>
          {CHAT.map(([text, me], i) => <p key={text} className={me ? 'is-me' : ''} style={{ animationDelay: `${0.3 + i * 0.35}s` }}>{text}</p>)}
        </div>
      )
    case 'T14':
      return <h2 className="puff t14-title">Ngọt như kẹo Tết</h2>
    case 'T15':
      return (
        <>
          <svg className="t15-frame" viewBox="0 0 390 520" aria-hidden="true">
            <path fill="#FBF1DF" fillRule="evenodd" d="M0 0h390v520H0zM44 404V194a151 151 0 0 1 302 0v210z" />
            <path fill="none" stroke="#A30F16" strokeWidth="5" d="M44 404V194a151 151 0 0 1 302 0v210z" />
            <path fill="none" stroke="#D9A648" strokeWidth="2" d="M34 414V194a161 161 0 0 1 322 0v220z" />
            <path stroke="#A30F16" strokeWidth="4" d="M195 43v361M44 210h302" opacity=".9" />
          </svg>
          <h2 className="t15-title">Xuân an lành</h2>
        </>
      )
    case 'T16':
      return <h2 className="t16-title">Chúc<br />mừng<br />năm mới</h2>
    case 'T17':
      return <h2 className="puff t17-title">Lộc rơi<br />trúng đầu!</h2>
  }
}
