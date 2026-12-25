import { CARD_H, CARD_W, type Card } from '../card/data'
import { cover, drawWebQr, preparePainter } from './paintCard'

const W = 1080
const H = 1920
const U = W / 390 // vẽ theo khổ 390x693

/** Ảnh đăng story: đúng thiệp khách thiết kế, chỉ có mã mở web, không bao giờ có QR ngân hàng */
export async function drawStory(link: string, card: Card): Promise<HTMLCanvasElement> {
  const [art] = await Promise.all([
    preparePainter(card, link, 2.5),
    document.fonts?.load("900 29px 'Phudu'", 'Quét mã là bóc'),
    document.fonts?.load("600 15px 'Archivo'", 'tapmyluck'),
  ])
  const canvas = document.createElement('canvas')
  canvas.width = W
  canvas.height = H
  const c = canvas.getContext('2d')!
  c.imageSmoothingQuality = 'high'
  c.scale(U, U)

  // Nền là nền của thiệp làm nhoè. Safari không có bộ lọc blur nên thu thật nhỏ rồi phóng dần lên
  const steps = [12, 24, 48, 120].map((w) => {
    const s = document.createElement('canvas')
    s.width = w
    s.height = Math.round((w * H) / W)
    const x = s.getContext('2d')!
    x.imageSmoothingQuality = 'high'
    return [s, x] as const
  })
  cover(steps[0][1], art.back, 0, 0, steps[0][0].width, steps[0][0].height)
  for (let i = 1; i < steps.length; i++) steps[i][1].drawImage(steps[i - 1][0], 0, 0, steps[i][0].width, steps[i][0].height)
  c.drawImage(steps.at(-1)![0], 0, 0, 390, H / U)
  c.fillStyle = art.light ? 'rgba(255,240,214,.35)' : 'rgba(42,8,10,.38)'
  c.fillRect(0, 0, 390, H / U)

  const shadow = (color: string, blur: number, y: number) => {
    c.shadowColor = color
    c.shadowBlur = blur * U
    c.shadowOffsetY = y * U
  }
  const ink = art.light ? '#A30F16' : '#FFF3DC'

  // Chừa phần trên cho thanh tên của Instagram, Facebook
  const w = art.hasCode ? 354 : 316
  const [x, y] = [(390 - w) / 2, art.hasCode ? 62 : 56]
  const k = w / CARD_W
  c.fillStyle = '#A30F16'
  shadow('rgba(30,4,4,.45)', 18, 8)
  c.fillRect(x, y, w, CARD_H * k)
  shadow('transparent', 0, 0)
  c.save()
  c.beginPath()
  c.rect(x, y, w, CARD_H * k)
  c.clip()
  c.translate(x, y)
  c.scale(k, k)
  art.paint(c)
  c.restore()

  c.textBaseline = 'alphabetic'
  if (art.hasCode) {
    // Dải lụa lời mời
    c.save()
    c.translate(195, 592)
    c.rotate((-2 * Math.PI) / 180)
    c.beginPath()
    for (const [px, py] of [[-150, -25], [150, -25], [136, 0], [150, 25], [-150, 25], [-136, 0]]) c.lineTo(px, py)
    c.closePath()
    shadow('rgba(40,0,10,.4)', 10, 4)
    c.fillStyle = art.light ? '#A30F16' : '#F3C766'
    c.fill()
    shadow('transparent', 0, 0)
    c.fillStyle = art.light ? '#FFF3DC' : '#7D0A11'
    c.font = "900 29px 'Phudu', sans-serif"
    c.textAlign = 'center'
    c.fillText('Quét mã là bóc', 0, 10.5)
    c.restore()
  } else {
    // Thiệp không có chỗ để mã thì mã nằm ngay bên dưới
    c.fillStyle = '#F3C766'
    shadow('rgba(30,4,4,.4)', 10, 4)
    c.fillRect(47, 499, 138, 138)
    shadow('transparent', 0, 0)
    c.fillStyle = '#fff'
    c.fillRect(50, 502, 132, 132)
    drawWebQr(c, link, 64, 516, 104)
    c.fillStyle = ink
    c.textAlign = 'left'
    c.font = "900 38px 'Phudu', sans-serif"
    c.fillText('Quét mã', 204, 562)
    c.fillText('là bóc', 204, 604)
  }
  c.fillStyle = ink
  c.textAlign = 'center'
  c.font = "600 15px 'Archivo', sans-serif"
  c.fillText('tapmyluck', 195, 666)
  return canvas
}
