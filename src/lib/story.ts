import { SCENES } from '../card/scenes'
import type { TemplateId } from '../card/data'
import { bagTitle } from '../../shared/name'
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

/** Ảnh story chỉ có mã mở web, không bao giờ có QR ngân hàng */
export async function drawStory(link: string, sender: string, template: TemplateId): Promise<HTMLCanvasElement> {
  const [title1, title2] = [bagTitle(sender).replace(/ có lộc cho bạn$/, ''), 'có lộc cho bạn']
  const fonts = [["900 44px 'Phudu'", title1 + title2], ["800 24px 'Phudu'", 'Quét mã hoặc bấm link để bóc bao'], ["600 17px 'Archivo'", 'tapmyluck']]
  const [scene, paper] = await Promise.all([
    load(`/story/${template}.jpg`),
    load('/img/paper.webp'),
    ...fonts.map(([font, text]) => document.fonts?.load(font, text) as unknown as Promise<HTMLImageElement>),
  ])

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
  const noShadow = () => shadow('transparent', 0, 0)

  // Cảnh vẽ sẵn cho từng mẫu, xem scripts/anh-link.mjs
  const edge = 446
  c.drawImage(scene, 0, 0, 390, edge)

  // Chừa phần trên cho thanh tên của Instagram, Facebook
  const light = SCENES[template].light
  c.fillStyle = light ? '#A30F16' : '#FFF3DC'
  shadow(light ? 'rgba(255,246,232,.85)' : 'rgba(40,0,10,.7)', light ? 8 : 10, light ? 0 : 2)
  c.textBaseline = 'alphabetic'
  ;[title1, title2].forEach((line, i) => {
    c.font = "900 46px 'Phudu', sans-serif"
    const size = Math.min(46, (46 * 342) / c.measureText(line).width)
    c.font = `900 ${size}px 'Phudu', sans-serif`
    c.fillText(line, 24, 104 + i * 48)
  })

  shadow('rgba(42,15,11,.35)', 18, -6)
  c.fillStyle = '#FBF1DF'
  c.fillRect(0, edge, 390, 300)
  noShadow()
  c.save()
  c.beginPath()
  c.rect(0, edge, 390, 300)
  c.clip()
  c.drawImage(paper, 0, edge, 390, 450)
  c.restore()

  // Mã mở web màu đỏ đậm để không lẫn với QR ngân hàng
  const box = { x: 24, y: 502, s: 140 }
  c.fillStyle = '#A30F16'
  c.fillRect(box.x, box.y, box.s, box.s)
  c.fillStyle = '#fff'
  c.fillRect(box.x + 3, box.y + 3, box.s - 6, box.s - 6)
  const { size, d } = qrPath(link)
  // Mỗi ô là số điểm ảnh nguyên để mã nét
  const cell = Math.floor(((box.s - 6) * U) / (size + 8))
  c.save()
  c.setTransform(cell, 0, 0, cell, Math.round((box.x + box.s / 2) * U - (cell * size) / 2), Math.round((box.y + box.s / 2) * U - (cell * size) / 2))
  c.fillStyle = '#8E0F16'
  c.fill(new Path2D(d))
  c.restore()

  c.fillStyle = '#2A0F0B'
  c.font = "800 24px 'Phudu', sans-serif"
  ;['Quét mã hoặc', 'bấm link để', 'bóc bao'].forEach((line, i) => c.fillText(line, 184, 526 + i * 29))
  c.fillStyle = '#A30F16'
  c.font = "600 17px 'Archivo', sans-serif"
  c.fillText('tapmyluck', 184, 632)
  return canvas
}
