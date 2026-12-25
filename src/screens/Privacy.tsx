import { BackIcon } from '../components'
import { navigate } from '../router'
import './Privacy.css'

const PARTS: [string, string[]][] = [
  ['Web giữ gì', [
    'Thiệp bạn gửi: lời chúc, QR, ảnh mặt nếu có. Tất cả được khoá lại trước khi rời máy bạn, chìa nằm trong link. Không có link thì người làm web cũng không đọc được.',
    'Tên bạn ghi trên thiệp và mẫu bạn chọn. Hai thứ này không khoá, để hiện ở ảnh xem trước của link.',
  ]],
  ['Web không làm gì', [
    'Không đăng nhập, không hỏi số điện thoại, không theo dõi, không quảng cáo.',
    'Không giữ tiền và không biết ai đã lì xì. Chuyển tiền là ở app ngân hàng của bạn.',
  ]],
  ['Ai xem được thiệp', [
    'Ai có link hoặc quét mã trên ảnh story đều xem được. Đăng story công khai thì người lạ cũng thấy QR của bạn.',
    'Chỉ dùng ảnh mặt của bạn, hoặc của người đã đồng ý.',
  ]],
  ['Giữ bao lâu', [
    'Thiệp tự xoá sau ngày 28/2/2027. Thiệp gửi sát hoặc sau ngày đó được giữ 7 ngày.',
    'Thiệp đang làm dở nằm trên máy bạn 24 giờ. Dùng máy chung thì bấm Xoá ở trang đầu trước khi đi.',
  ]],
  ['Muốn xoá sớm', [
    'Mở lại link thiệp trên đúng máy và đúng trình duyệt đã tạo ra nó, kéo xuống dưới, bấm “Xoá thiệp này”.',
    'Bản sao lưu tự động ở nơi lưu trữ mất hẳn sau tối đa 30 ngày.',
  ]],
  ['Gặp thiệp xấu', [
    'Bóc bao rồi bấm “Báo xấu” ở cuối thiệp. Lúc đó người làm web mới mở được thiệp ấy để xem và xoá.',
  ]],
]

export function Privacy() {
  return (
    <main className="privacy">
      {/* Vào từ thiệp thì lùi về đúng thiệp đó */}
      <button type="button" className="back" aria-label="Quay lại" onClick={() => (history.length > 1 ? history.back() : navigate('/', true))}><BackIcon /></button>
      <h1>Riêng tư</h1>
      {PARTS.map(([title, lines]) => (
        <section key={title}>
          <h2>{title}</h2>
          {lines.map((l) => <p key={l}>{l}</p>)}
        </section>
      ))}
    </main>
  )
}
