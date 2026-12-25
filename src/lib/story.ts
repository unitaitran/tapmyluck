import { SCENES, STORY, type Who } from '../card/scenes'
import type { TemplateId } from '../card/data'
import { artOf } from './art'
import { qrPath } from './qrPath'

const W = 1080
const H = 1920
const U = W / 390 // vẽ theo khổ 390x693

const load = (src: string) =>
  new Promise<HTMLImageElement>((ok, fail) => {
    const img = new Image()
    img.onload = () => ok(img)
    img.onerror = fail
    img.src = src
  })

/** Tâm ô mã và độ phóng của phong bao, khớp với .bag-env trong BagScene.css */
const BAG: Record<Who | 'none', [top: number, scale: number]> = { wgoat: [246, 1], boy: [300, 1], girl: [300, 1], plush: [300, 1], lion: [338, 0.94], none: [222, 1.14] }
const TILT = (-3 * Math.PI) / 180

/** Ảnh story chỉ có mã mở web, không bao giờ có QR ngân hàng */
export async function drawStory(link: string, sender: string, template: TemplateId): Promise<HTMLCanvasElement> {
  const line1 = sender ? `${sender} gửi bạn` : 'Gửi bạn'
  const line2 = 'một bao lộc'
  const call = 'Quét mã là bóc'
  const [art] = await Promise.all([
    load(artOf('story', template)),
    document.fonts?.load("900 44px 'Phudu'", line1 + line2 + call),
    document.fonts?.load("600 17px 'Archivo'", 'tapmyluck'),
  ])
  const { light, who, extra } = SCENES[template]

  const canvas = document.createElement('canvas')
  canvas.width = W
  canvas.height = H
  const c = canvas.getContext('2d')!
  c.scale(U, U)
  const shadow = (color: string, blur: number, y: number) => {
    c.shadowColor = color
    c.shadowBlur = blur * U
    c.shadowOffsetY = y * U
  }

  // Cảnh vẽ sẵn cho từng mẫu, xem scripts/anh-link.mjs
  c.drawImage(art, 0, 0, 390, H / U)

  // Chừa phần trên cho thanh tên của Instagram, Facebook
  const ink = light ? '#A30F16' : '#FFF3DC'
  c.textAlign = 'center'
  c.textBaseline = 'alphabetic'
  const title = (text: string, size: number, y: number) => {
    c.font = `900 ${size}px 'Phudu', sans-serif`
    const fit = Math.min(size, (size * 342) / c.measureText(text).width)
    c.font = `900 ${fit}px 'Phudu', sans-serif`
    c.fillStyle = ink
    shadow(light ? 'rgba(255,246,232,.95)' : 'rgba(40,0,10,.75)', 10, light ? 0 : 2)
    // Vẽ hai lần cho quầng sáng đậm hơn, chữ tách khỏi nền hoa
    c.fillText(text, 195, y)
    c.fillText(text, 195, y)
  }
  title(line1, 32, 88)
  title(line2, 58, 143)

  // Mã in trên phong bao, nghiêng theo bao. Màu đỏ đậm để không lẫn với QR ngân hàng
  const { zoom, top } = STORY.stage(who, extra)
  const [bagTop, bagScale] = BAG[who ?? 'none']
  const k = zoom * bagScale
  c.save()
  c.translate(195, top + (bagTop + 149 * bagScale) * zoom)
  c.rotate(TILT)
  c.translate(0, -20 * k)
  const side = 150 * k
  shadow('rgba(40,0,10,.35)', 8, 3)
  c.fillStyle = '#F3C766'
  c.fillRect(-side / 2 - 3, -side / 2 - 3, side + 6, side + 6)
  shadow('transparent', 0, 0)
  c.fillStyle = '#fff'
  c.fillRect(-side / 2, -side / 2, side, side)
  const { size, d } = qrPath(link)
  const cell = side / (size + 8)
  c.scale(cell, cell)
  c.translate(-size / 2, -size / 2)
  c.fillStyle = '#8E0F16'
  c.fill(new Path2D(d))
  c.restore()

  // Dải lụa lời mời
  c.save()
  c.translate(195, 628)
  c.rotate((-2 * Math.PI) / 180)
  c.beginPath()
  for (const [x, y] of [[-150, -25], [150, -25], [136, 0], [150, 25], [-150, 25], [-136, 0]]) c.lineTo(x, y)
  c.closePath()
  shadow('rgba(40,0,10,.4)', 10, 4)
  c.fillStyle = light ? '#A30F16' : '#F3C766'
  c.fill()
  shadow('transparent', 0, 0)
  c.fillStyle = light ? '#FFF3DC' : '#7D0A11'
  c.font = "900 29px 'Phudu', sans-serif"
  c.fillText(call, 0, 10.5)
  c.restore()

  c.fillStyle = ink
  shadow(light ? 'rgba(255,246,232,.95)' : 'rgba(40,0,10,.75)', 6, 0)
  c.font = "600 15px 'Archivo', sans-serif"
  c.fillText('tapmyluck', 195, 676)
  return canvas
}
