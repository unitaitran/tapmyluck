import {
  CARD_H, CARD_W, FACE_MASK, FRAMES, QR_BOX, SHAPES, STICKERS, TEXT_COLORS, TEXT_FONTS, isFar, lipHidden, lookOf, stickerSrc, textSize,
  type Card, type Sticker,
} from '../card/data'
import { sprite } from '../card/EffectLayer'
import { FEW_LIXI, paintLoop } from '../card/loop'
import { artOf } from './art'
import { paintWords } from './paintWords'
import { qrPath } from './qrPath'

type Ctx = CanvasRenderingContext2D
type Pic = HTMLCanvasElement
type Item = { pic: Pic; x: number; y: number; r: number }

export const loadImage = (src: string) =>
  new Promise<HTMLImageElement>((ok, fail) => {
    const img = new Image()
    img.onload = () => ok(img)
    img.onerror = () => fail(new Error(src))
    img.src = src
  })

/** Mẫu nào có phần vẽ sẵn ở lớp dưới, lớp trên. Khớp với TemplateBack và TemplateArt */
const HAS_BACK = ['T10', 'T11', 'T12', 'T14']
const HAS_TOP = ['T1', 'T2', 'T3', 'T5', 'T10', 'T11', 'T12', 'T13', 'T15']

/**
 * Vẽ lại đúng thiệp khách đã thiết kế lên canvas, để lưu thành ảnh hoặc ảnh động.
 * Thứ tự lớp phải giống CardView. Mã ngân hàng luôn được thay bằng mã đỏ mở web.
 */
export async function preparePainter(card: Card, link: string, density: number) {
  const { figure, slot, bg, darkText, freeQr } = lookOf(card)
  const own = !card.character
  const id = card.template
  const face = card.face?.on ? figure?.face : undefined
  const noLip = lipHidden(card)
  const front = noLip ? null : figure?.front
  const far = isFar(card.effect)
  const texts = card.stickers.filter((s) => s.kind === 'text')

  const letters = 'aăâeêoôơuưđ Lộc' + Object.values(card.words).join('') + card.sender + card.caption

  // Tải hết hình và font một lượt
  const maybe = (src: string | null | undefined | false) => (src ? loadImage(src) : null)
  const [back, under, over, body, mask, shade, photo, hands, lip, plush, red] = await Promise.all([
    loadImage(bg.src ?? artOf('lop', bg.cls!)),
    maybe(own && HAS_BACK.includes(id) && artOf('lop', `${id}-duoi`)),
    maybe(own && HAS_TOP.includes(id) && artOf('lop', `${id}-tren`)),
    maybe(face?.body ?? figure?.body),
    maybe(face && FACE_MASK),
    maybe(face?.shade),
    maybe(card.face?.src),
    maybe(front),
    maybe(own && id === 'T5' && !noLip && '/img/wlip.webp'),
    maybe(own && id === 'T13' && '/img/plush.webp'),
    maybe(slot && !card.withQr && '/img/redpaper.webp'),
  ])
  const kinds = [...new Set(card.stickers.map((s) => s.kind))].filter((k) => k !== 'text' && k !== 'photo')
  const pics = new Map(await Promise.all(kinds.map(async (k) => [k as string, await loadImage(stickerSrc(k as Exclude<typeof k, 'text'>))] as const)))
  await Promise.all([
    sprite('lixi').decode(), sprite('hoamai').decode(), sprite('lantern').decode(),
    ...texts.map((s) => document.fonts?.load(TEXT_FONTS[s.font ?? 'phudu'].css.replace('SIZE', '40px'), s.text || 'a')),
    // Chữ của mẫu dùng mấy font này, tải đủ mới đo đúng
    ...["900 40px 'Phudu'", "800 21px 'Phudu'", "700 40px 'Charm'", "600 28px 'Lexend'", "600 14px 'Archivo'", "400 14px 'Archivo'"].map((f) => document.fonts?.load(f, letters)),
  ])

  const sheet = (w = CARD_W, h = CARD_H): [Pic, Ctx] => {
    const pic = document.createElement('canvas')
    pic.width = Math.ceil(w * density)
    pic.height = Math.ceil(h * density)
    const c = pic.getContext('2d')!
    c.scale(density, density)
    c.imageSmoothingQuality = 'high'
    return [pic, c]
  }
  // Bóng đổ của canvas tính theo điểm ảnh thật, không co theo khung
  const shade3 = (c: Ctx, y: number, blur: number, alpha: number) => {
    c.shadowColor = `rgba(20,4,2,${alpha})`
    c.shadowBlur = blur * density
    c.shadowOffsetY = y * density
  }

  const [ground, g] = sheet()
  cover(g, back, 0, 0, CARD_W, CARD_H)
  if (under) g.drawImage(under, 0, 0, CARD_W, CARD_H)

  const drawSticker = (s: Sticker): Item | null => {
    if (s.kind === 'text') return drawWords(s)
    const h = s.w * STICKERS[s.kind].ratio
    const pad = 14
    const [pic, c] = sheet(s.w + pad * 2, h + pad * 2)
    c.translate(pad, pad)
    if (s.kind !== 'photo') {
      shade3(c, 3, 8, 0.3)
      c.drawImage(pics.get(s.kind)!, 0, 0, s.w, h)
    } else {
      if (!photo) return null
      const k = s.w / 100
      const path = new Path2D(SHAPES[s.shape ?? 'circle'].d)
      c.scale(k, k)
      c.lineWidth = 9
      c.lineJoin = 'round'
      c.strokeStyle = c.fillStyle = '#fff'
      shade3(c, 3, 8, 0.35)
      c.stroke(path)
      c.shadowColor = 'transparent'
      c.fill(path)
      c.clip(path)
      c.drawImage(photo, 0, 0, 100, 100)
    }
    return { pic, x: s.x, y: s.y, r: s.r }
  }

  const drawWords = (s: Sticker): Item | null => {
    if (!s.text) return null
    const size = textSize(s.w)
    const { fill, edge } = TEXT_COLORS[s.color ?? 'red']
    const font = TEXT_FONTS[s.font ?? 'phudu'].css.replace('SIZE', `${size}px`)
    const [, probe] = sheet(1, 1)
    probe.font = font
    const lines = wrap(probe, s.text, size * 11)
    const w = Math.max(...lines.map((l) => probe.measureText(l).width))
    const e = Math.max(1, size * 0.07)
    const pad = e * 6 + size * 0.3
    const lh = size * 1.22
    const [pic, c] = sheet(w + pad * 2, lh * lines.length + pad * 2)
    c.font = font
    c.textAlign = 'center'
    const put = (dx: number, dy: number) => lines.forEach((l, i) => c.fillText(l, pad + w / 2 + dx, pad + i * lh + baseline(c, lh) + dy))
    c.fillStyle = edge
    shade3(c, e * 2, e * 3, 0.35)
    put(0, 0)
    c.shadowColor = 'transparent'
    for (let i = 0; i < 12; i++) put(Math.cos((i * Math.PI) / 6) * e, Math.sin((i * Math.PI) / 6) * e)
    c.fillStyle = fill
    put(0, 0)
    return { pic, x: s.x, y: s.y, r: s.r }
  }
  const items = card.stickers.map((s) => ({ back: s.back, item: drawSticker(s) })).filter((s): s is { back: typeof s.back; item: Item } => !!s.item)

  // Nhân vật và mặt khách
  let who: Pic | null = null
  if (figure && body) {
    const [pic, c] = sheet()
    const { box } = figure
    c.drawImage(body, box.left, box.top, box.width, box.height)
    if (face && mask && shade && photo) {
      const [x, y, w] = face.at
      const side = w * box.width
      const [cut, m] = sheet(side, side)
      m.drawImage(photo, 0, 0, side, side)
      m.globalCompositeOperation = 'destination-in'
      m.drawImage(mask, 0, 0, side, side)
      const [l, t] = [box.left + x * box.width, box.top + y * box.height]
      c.drawImage(cut, l, t, cut.width / density, cut.height / density)
      c.drawImage(shade, l, t, side, side)
    }
    who = pic
  }

  // Khung của mẫu vẽ sẵn, chữ thì viết đúng như khách đã sửa
  let art: Pic | null = null
  if (own && id !== 'T0') {
    const [pic, c] = sheet()
    if (over) c.drawImage(over, 0, 0, CARD_W, CARD_H)
    paintWords(c, card, darkText, density, plush)
    if (lip) c.drawImage(lip, 123, 187, 270, 467)
    art = pic
  }

  // Thẻ mã, rồi tay hoặc môi nhân vật đè lên mép thẻ
  let tag: Pic | null = null
  if (slot || (hands && figure)) {
    const [pic, c] = sheet()
    if (slot) {
      const h = slot.noCaption ? 139 : 164
      const left = freeQr && card.qrAt ? card.qrAt.x - QR_BOX.w / 2 : (slot.left ?? 125)
      const top = freeQr && card.qrAt ? card.qrAt.y - QR_BOX.h / 2 : slot.top
      const k = (card.qrSize / 100) * (slot.scale ?? 1)
      c.save()
      c.translate(left + 70, top + h * 0.45)
      c.rotate((slot.angle * Math.PI) / 180)
      c.scale(k, k)
      c.translate(-70, -h * 0.45)
      c.fillStyle = FRAMES[card.frame].color
      shade3(c, 8, 16, 0.4)
      c.fillRect(0, 0, 140, h)
      c.shadowColor = 'transparent'
      if (card.withQr) {
        c.fillStyle = '#fff'
        c.fillRect(5, 5, 130, h - 10)
        drawWebQr(c, link, 15, 19, 110)
      } else {
        cover(c, red!, 5, 5, 130, h - 10)
        c.font = "700 62px 'Charm'"
        c.fillStyle = '#ffdf8e'
        c.textAlign = 'center'
        const word = card.words.loc ?? 'Lộc'
        const size = Math.min(62, (62 * 122) / Math.max(1, c.measureText(word).width))
        c.font = `700 ${size}px 'Charm'`
        c.fillText(word, 70, 19 + baseline(c, 104))
      }
      if (!slot.noCaption && card.caption) {
        c.font = "600 13px 'Archivo'"
        c.fillStyle = card.withQr ? '#2a0f0b' : '#ffdf8e'
        c.textAlign = 'center'
        const size = Math.min(13, (13 * 118) / c.measureText(card.caption).width)
        c.font = `600 ${size}px 'Archivo'`
        c.fillText(card.caption, 70, 137 + baseline(c, 17))
      }
      c.restore()
    }
    if (hands && figure) {
      const { box } = figure
      if (!figure.split) c.drawImage(hands, box.left, box.top, box.width, box.height)
      else for (const side of [-1, 1]) {
        c.save()
        c.beginPath()
        c.rect(box.left + (side < 0 ? 0 : box.width / 2) + side * 22, box.top, box.width / 2, box.height)
        c.clip()
        c.drawImage(hands, box.left + side * 22, box.top, box.width, box.height)
        c.restore()
      }
    }
    tag = pic
  }

  const wave = (t: number, times: number, at = 0) => Math.sin((t * times + at) * Math.PI * 2)
  /** t bỏ trống là ảnh đứng yên. Có t thì là khung của ảnh động, vòng lặp khít từ 0 tới 1 */
  const paint = (c: Ctx, t?: number) => {
    const moving = t !== undefined
    const now = t ?? 0.3
    const full = (pic: Pic | null) => pic && c.drawImage(pic, 0, 0, pic.width / density, pic.height / density)
    // Nhân vật cùng thẻ mã nhún theo nhau, tâm xoay ở chân
    const bob = (pic: Pic | null) => {
      if (!moving || !who || !slot) return full(pic)
      c.save()
      c.translate(195, CARD_H + 20)
      c.rotate(wave(now, 1) * 0.022)
      c.scale(1, 1 + Math.abs(wave(now, 1, 0.125)) * 0.018)
      c.translate(-195, -CARD_H - 20)
      full(pic)
      c.restore()
    }
    const put = ({ pic, x, y, r }: Item, i: number) => {
      const [w, h] = [pic.width / density, pic.height / density]
      c.save()
      c.translate(x, y)
      c.rotate(((r + (moving ? wave(now, 1 + (i % 2), i * 0.29) * 4 : 0)) * Math.PI) / 180)
      c.drawImage(pic, -w / 2, -h / 2, w, h)
      c.restore()
    }
    const effect = moving && card.effect === 'none' ? 'petals' : card.effect
    full(ground)
    if (far) paintLoop(c, effect, now)
    items.forEach((s, i) => s.back && put(s.item, i))
    bob(who)
    if (!far) paintLoop(c, effect, now)
    full(art)
    items.forEach((s, i) => !s.back && put(s.item, i))
    if (moving && effect !== 'lixi') paintLoop(c, 'lixi', now, FEW_LIXI)
    bob(tag)
  }
  return { paint, back, hasCode: !!slot && card.withQr, light: !!bg.light }
}

/** Mã mở web, màu đỏ đậm để không lẫn với mã ngân hàng */
export function drawWebQr(c: Ctx, link: string, x: number, y: number, side: number) {
  const { size, d } = qrPath(link)
  c.save()
  c.translate(x, y)
  c.scale(side / size, side / size)
  c.fillStyle = '#8E0F16'
  c.fill(new Path2D(d))
  c.restore()
}

/** Như object-fit: cover */
export function cover(c: Ctx, img: HTMLImageElement, x: number, y: number, w: number, h: number) {
  const k = Math.max(w / img.naturalWidth, h / img.naturalHeight)
  const [sw, sh] = [w / k, h / k]
  c.drawImage(img, (img.naturalWidth - sw) / 2, (img.naturalHeight - sh) / 2, sw, sh, x, y, w, h)
}

/** Từ mép trên của dòng cao lh tới chân chữ, giống cách trình duyệt xếp chữ */
function baseline(c: Ctx, lh: number) {
  const m = c.measureText('Hg')
  return (lh - m.fontBoundingBoxAscent - m.fontBoundingBoxDescent) / 2 + m.fontBoundingBoxAscent
}

/** Ngắt dòng như trên thiệp: giữ chỗ khách xuống dòng, hết bề rộng thì xuống, từ quá dài thì cắt ngang */
function wrap(c: Ctx, text: string, max: number) {
  const out: string[] = []
  for (const row of text.split('\n')) {
    let line = ''
    for (const word of row.split(' ')) {
      const next = line ? `${line} ${word}` : word
      if (c.measureText(next).width <= max) { line = next; continue }
      if (line) out.push(line)
      line = ''
      for (const ch of word) {
        if (line && c.measureText(line + ch).width > max) { out.push(line); line = '' }
        line += ch
      }
    }
    out.push(line)
  }
  return out
}
