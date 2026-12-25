import { CARD_H as H, CARD_W as W, type EffectId } from './data'
import { draw } from './EffectLayer'

const TURN = Math.PI * 2
type Flow = { cols: number; rows: number; size: [number, number]; up?: boolean; colors: string[] }

/** Hình bay phải nối vòng khít: mỗi cột là một chuỗi hình giống nhau, hết một vòng thì hình này tới đúng chỗ hình kế */
const FLOW: Record<Exclude<EffectId, 'none' | 'fireworks'>, Flow> = {
  petals: { cols: 6, rows: 3, size: [7, 11], colors: ['#f7b9c6', '#f39ab0', '#fbd3da'] },
  mai: { cols: 5, rows: 3, size: [20, 32], colors: [''] },
  lixi: { cols: 5, rows: 3, size: [28, 42], colors: [''] },
  hearts: { cols: 6, rows: 3, size: [8, 15], up: true, colors: ['#f0567f', '#ff8fab', '#e0252f'] },
  gold: { cols: 9, rows: 3, size: [1.6, 3.2], colors: ['#ffe3a0', '#f3c766'] },
  lanterns: { cols: 4, rows: 3, size: [24, 40], up: true, colors: [''] },
  confetti: { cols: 8, rows: 4, size: [8, 12], colors: ['#ffd774', '#ffb84d', '#f39ab0', '#2f9e6b', '#ffffff'] },
}
/** Vài bao lì xì rơi thêm cho ảnh động */
export const FEW_LIXI: Flow = { cols: 4, rows: 2, size: [30, 42], colors: [''] }

const mod = (v: number) => v - Math.floor(v)
/** Số giả ngẫu nhiên cố định, để khung nào cũng khớp nhau */
const seed = (n: number) => mod(Math.sin(n * 127.1 + 11.7) * 43758.5453)
const BURSTS: [number, number, number, string][] = [[66, 150, 0, '#ffd774'], [326, 140, 0.34, '#ff9ecb'], [340, 300, 0.67, '#9be8c1'], [48, 320, 0.5, '#ff6b5e']]

/** Hiệu ứng của thiệp ở thời điểm t trong vòng lặp, t từ 0 tới 1 */
export function paintLoop(c: CanvasRenderingContext2D, effect: EffectId, t: number, flow?: Flow) {
  if (effect === 'none') return
  if (effect === 'fireworks') {
    c.save()
    c.lineCap = 'round'
    c.lineWidth = 3.2
    BURSTS.forEach(([x, y, at, color], n) => {
      const age = mod(t - at) / 0.6
      if (age >= 1) return
      c.globalAlpha = Math.min(1, 1.7 * (1 - age))
      for (let i = 0; i < 30; i++) {
        const a = (i / 30) * TURN + n
        const far = (i % 3 ? 92 : 52) * (1 - (1 - age) ** 2.4)
        const near = Math.max(0, far - 18 * (1 - age))
        const drop = 26 * age * age
        c.strokeStyle = i % 5 ? color : '#fff'
        c.beginPath()
        c.moveTo(x + Math.cos(a) * near, y + Math.sin(a) * near + drop)
        c.lineTo(x + Math.cos(a) * far, y + Math.sin(a) * far + drop)
        c.stroke()
      }
    })
    c.restore()
    return
  }
  const { cols, rows, size, up, colors } = flow ?? FLOW[effect]
  for (let col = 0; col < cols; col++) {
    const [r1, r2, r3] = [seed(col), seed(col + 40), seed(col + 80)]
    for (let row = 0; row < rows; row++) {
      // Mọi thứ chỉ phụ thuộc p, nên vòng lặp khít
      const p = mod((row + t + r1) / rows)
      const y = p * (H + 90) - 45
      draw(c, effect, {
        x: ((col + 0.2 + r2 * 0.6) / cols) * W + Math.sin(p * TURN * 2 + r3 * 6) * 12,
        y: up ? H - y : y,
        s: size[0] + r3 * (size[1] - size[0]),
        a: effect === 'lixi' || effect === 'hearts' ? Math.sin(p * TURN * 2 + r2 * 6) * 0.3 : effect === 'lanterns' ? 0 : p * TURN * (r2 > 0.5 ? 1 : -1) + r3 * 6,
        f: p * TURN * (effect === 'gold' ? 4 : 2) + r1 * 6,
        c: colors[col % colors.length],
        vx: 0, vy: 0, spin: 0, fs: 0, life: 1, max: 1,
      })
    }
  }
}
