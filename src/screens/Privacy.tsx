import { BackIcon } from '../components'
import { navigate } from '../router'
import './Privacy.css'

const PARTS: [string, string[]][] = [
  ['Web giữ gì', [
    'Lì xì bạn gửi: lời chúc, QR, ảnh mặt nếu có. Tất cả được khoá lại trước khi rời máy bạn. Web chỉ cất bản đã khoá, còn chìa là đoạn mã trong link và web không lưu lại.',
    'Tên bạn ghi trên lì xì và mẫu bạn chọn. Hai thứ này không khoá, để hiện ở ảnh xem trước của link.',
  ]],
  ['Web không làm gì', [
    'Không đăng nhập, không hỏi số điện thoại, không theo dõi, không quảng cáo.',
    'Không giữ tiền và không biết ai đã lì xì. Chuyển tiền là ở app ngân hàng của bạn.',
  ]],
  ['Ai xem được lì xì', [
    'Ai có link hoặc quét mã trên ảnh story đều xem được. Đăng story công khai thì người lạ cũng thấy QR của bạn.',
    'Ảnh lưu và ảnh động giống hệt lì xì bạn làm, có cả ảnh mặt bạn đã gắn. Riêng QR nhận tiền được thay bằng mã mở web.',
    'Chỉ dùng ảnh mặt của bạn, hoặc của người đã đồng ý.',
  ]],
  ['Giữ bao lâu', [
    'Lì xì tự xoá sau ngày 28/2/2027. Lì xì gửi sát hoặc sau ngày đó được giữ 7 ngày.',
    'Lì xì đang làm dở nằm trên máy bạn 24 giờ. Dùng máy chung thì bấm Xoá ở trang đầu trước khi đi.',
  ]],
  ['Muốn xoá sớm', [
    'Mở lại link lì xì trên đúng máy và đúng trình duyệt đã tạo ra nó, kéo xuống dưới, bấm “Xoá lì xì này”.',
    'Bản sao lưu tự động ở nơi lưu trữ mất hẳn sau tối đa 30 ngày.',
  ]],
  ['Gặp lì xì xấu', [
    'Bóc bao rồi bấm “Báo xấu” ở cuối lì xì. Lúc đó người làm web mới mở được lì xì ấy để xem và xoá.',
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
