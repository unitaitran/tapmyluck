import { playTap } from './sound'
import './tapLoc.css'

/** Ngón tay đi xa hơn chừng này là kéo, không phải bấm */
const DRAG = 10
const MOST = 8

/** Bấm vào đâu cũng như gõ cửa: chữ "cốc!", "lộc!" thay phiên bật ra kèm tiếng gõ. Chạy một lần cho cả web */
export function startTapLoc() {
  const layer = document.createElement('div')
  layer.className = 'taps'
  layer.setAttribute('aria-hidden', 'true')
  document.body.append(layer)
  // Tải trước font để chữ đầu tiên không hiện bằng font khác
  document.fonts?.load("600 33px 'Lexend'", 'cốc! lộc!').catch(() => {})

  let from = { x: 0, y: 0 }
  let last = { x: 0, y: 0, at: -1000 }
  let first = false
  window.addEventListener('pointerdown', (e) => { from = { x: e.clientX, y: e.clientY } }, { capture: true, passive: true })

  // Nghe sau cùng, để lúc bấm tắt loa thì tiếng gõ cũng im luôn
  window.addEventListener('click', (e) => {
    if (!e.isTrusted) return
    let { clientX: x, clientY: y } = e
    if (e.detail === 0) {
      // Bấm bằng bàn phím thì không có toạ độ
      const r = (e.target as Element).getBoundingClientRect()
      x = r.left + r.width / 2
      y = r.top + r.height / 2
    } else if (Math.hypot(x - from.x, y - from.y) > DRAG) return
    // Bấm vào nhãn thì trình duyệt tự bấm thêm vào ô bên trong, chỉ tính một lần
    if (e.timeStamp - last.at < 40 && x === last.x && y === last.y) return
    last = { x, y, at: e.timeStamp }
    first = !first
    playTap(first)
    if (x || y) pop(layer, x, y, first ? 'cốc!' : 'lộc!')
  })
}

function pop(layer: HTMLElement, x: number, y: number, text: string) {
  const tap = document.createElement('div')
  tap.className = 'tap'
  tap.style.left = `${x}px`
  tap.style.top = `${y}px`
  const word = document.createElement('b')
  word.textContent = text
  // Sát mép thì lùi vào cho chữ không bị cắt
  word.style.left = `${Math.max(46, Math.min(innerWidth - 46, x)) - x}px`
  word.style.top = `${Math.max(76, y) - y}px`
  word.style.setProperty('--r', `${Math.round(Math.random() * 20 - 10)}deg`)
  tap.append(document.createElement('i'), document.createElement('i'), word)
  if (layer.childElementCount >= MOST) layer.firstElementChild!.remove()
  layer.append(tap)
  setTimeout(() => tap.remove(), 850)
}
