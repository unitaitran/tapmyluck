import type { TemplateId } from './data'
import { Words } from './Words'

/** Phần nằm dưới nhân vật và dưới các hình ở lớp sau */
export function TemplateBack({ id }: { id: TemplateId }) {
  if (id === 'T10') return <div className="t10-stamp"><div /></div>
  if (id === 'T11') return <div className="t11-paper" />
  if (id === 'T12') return <div className="t12-paper" />
  if (id === 'T14') return <div className="t14-plate" />
  return null
}

const CHAT = [['Ê', 0], ['Gì á', 1], ['Năm mới rồi đó', 0], ['Rồi sao', 1], ['Cho xin tí lộc nè', 0]] as const
/** Chỗ viết được cả câu */
const WIDE = 70
const block = { display: 'block' } as const

/**
 * Chữ và khung riêng của từng mẫu, nằm trên nhân vật và dưới sticker. Chữ nào cũng qua Words để khách sửa được.
 * Lúc lưu ảnh: phần không phải chữ được vẽ sẵn (npm run anh-link -- lop), chữ thì paintCard.ts đọc từ trang ra
 */
export function TemplateArt({ id, sender, darkText, noLip }: { id: TemplateId; sender: string; darkText: boolean; noLip?: boolean }) {
  const ink = { color: darkText ? '#A30F16' : '#FBF1DF' }
  switch (id) {
    case 'T0':
      return null
    case 'T1':
      return <Words as="h2" className="t1-banner" k="a" base="Xin chút lộc xuân!" />
    case 'T2':
      return (
        <>
          <Words as="div" split className="t2-scroll" style={{ left: 22 }} k="a" base="Tân niên hạnh phúc bình an tiến" max={48} />
          <Words as="div" split className="t2-scroll" style={{ left: 288 }} k="b" base="Xuân nhật vinh hoa phú quý lai" max={48} />
          <div className="t2-diamond" />
          <Words as="h2" className="t2-loc" k="c" base="Lộc" max={12} />
          <p className="t2-from">
            <Words style={block} k="d" base={sender || 'Nhà mình'} fluid />
            <Words style={block} k="e" base="kính chúc Tết Đinh Mùi" />
          </p>
        </>
      )
    case 'T3':
      return (
        <>
          <Words as="h2" className="t3-title" style={{ maxWidth: 104 }} k="a" base={'Xuân\nĐinh\nMùi'} />
          <div className="t3-seal"><Words style={{ ...block, maxWidth: 44, textAlign: 'center' }} k="b" base="Lộc" max={12} /></div>
          <Words as="p" className="t3-text" k="c" base="Chúc cả nhà một năm đủ đầy" lines={3} max={WIDE} />
        </>
      )
    case 'T4':
      return (
        <>
          <Words as="h2" className="t4-title" k="a" base="An khang thịnh vượng" />
          <Words as="p" className="t4-text" k="b" base="Kính chúc Tết Đinh Mùi 2027" max={50} />
        </>
      )
    case 'T5':
      return (
        <>
          <Words as="h2" className="t5-title" style={ink} k="a" base={'Giao thừa\nan lành'} />
          <img className="t5-env" src="/img/envl.webp" alt="" draggable={false} />
          {!noLip && <img className="t5-lip" src="/img/wlip.webp" alt="" draggable={false} />}
          <Words as="p" className="t5-text" style={ink} k="b" base={'Năm mới\nbình an,\nnhà mình nhé!'} lines={3} max={WIDE} />
        </>
      )
    case 'T6':
      return <Words as="h2" className="t6-title" style={ink} k="a" base="Xin tí lộc nè!" />
    case 'T7':
      return <Words as="h2" className="puff t7-title" k="a" base="Trăng tròn lộc đầy" />
    case 'T8':
      return <Words as="h2" className="puff t8-title" k="a" base="Lộc tới tới tới!" />
    case 'T9':
      return <Words as="h2" className="puff t9-title" k="a" base="Khai xuân!" />
    case 'T10':
      return (
        <>
          <div className="t10-post">
            <Words as="p" k="a" base="Bưu chính" />
            <Words as="b" style={block} k="b" base="Lộc Lá" />
          </div>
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
          <Words as="div" className="t11-head" k="a" base="Tháng Giêng" />
          <Words as="b" style={{ whiteSpace: 'nowrap' }} k="b" base="1" max={8} />
          <Words as="strong" k="c" base="Mùng Một Tết" />
          <Words k="d" base="Thứ Bảy, 6 tháng 2 năm 2027" max={50} />
        </div>
      )
    case 'T12':
      return (
        <div className="t12-ticket">
          <Words as="h2" k="a" base="Phiếu nhận lộc" />
          <Words as="p" k="b" base="Năm Đinh Mùi 2027" />
          <dl>
            <Words as="dt" style={{ whiteSpace: 'nowrap' }} k="c" base="Người nhận" max={20} /><Words as="dd" k="d" base={sender || 'Nhà mình'} fluid />
            <Words as="dt" style={{ whiteSpace: 'nowrap' }} k="e" base="Người phát" max={20} /><Words as="dd" k="f" base="Bạn chứ ai" />
            <Words as="dt" style={{ whiteSpace: 'nowrap' }} k="g" base="Số lượng" max={20} /><Words as="dd" k="h" base="Tuỳ tâm" />
          </dl>
          <div className="t12-seal"><Words style={{ ...block, maxWidth: 76 }} k="i" base={'Đã\nduyệt'} max={20} /></div>
          <Words as="small" k="j" base={'Có giá trị\nhết tháng Giêng'} />
        </div>
      )
    case 'T13':
      return (
        <div className="t13-chat">
          <div className="t13-top"><img src="/img/plush.webp" alt="" draggable={false} /><Words as="b" style={{ maxWidth: 300 }} k="a" base={sender || 'Bạn thân'} fluid /></div>
          {CHAT.map(([text, me], i) => <Words as="p" key={i} box className={me ? 'is-me' : ''} style={{ animationDelay: `${0.3 + i * 0.35}s` }} k={`p${i}`} base={text} max={36} />)}
        </div>
      )
    case 'T14':
      return <Words as="h2" className="puff t14-title" k="a" base="Ngọt như kẹo Tết" />
    case 'T15':
      return (
        <>
          <svg className="t15-frame" viewBox="0 0 390 520" aria-hidden="true">
            <path fill="#FBF1DF" fillRule="evenodd" d="M0 0h390v520H0zM44 404V194a151 151 0 0 1 302 0v210z" />
            <path fill="none" stroke="#A30F16" strokeWidth="5" d="M44 404V194a151 151 0 0 1 302 0v210z" />
            <path fill="none" stroke="#D9A648" strokeWidth="2" d="M34 414V194a161 161 0 0 1 322 0v220z" />
            <path stroke="#A30F16" strokeWidth="4" d="M195 43v361M44 210h302" opacity=".9" />
          </svg>
          <Words as="h2" className="t15-title" k="a" base="Xuân an lành" />
        </>
      )
    case 'T16':
      return <Words as="h2" className="t16-title" style={{ left: 85, right: 85 }} k="a" base={'Chúc\nmừng\nnăm mới'} max={50} />
    case 'T17':
      return <Words as="h2" className="puff t17-title" k="a" base={'Lộc rơi\ntrúng đầu!'} />
  }
}
