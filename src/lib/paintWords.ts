import { createElement } from 'react'
import { flushSync } from 'react-dom'
import { createRoot } from 'react-dom/client'
import type { Card } from '../card/data'
import '../card/CardView.css'
import '../card/templates.css'
import { TemplateArt } from '../card/TemplateArt'
import { WordsContext } from '../card/Words'

type Ctx = CanvasRenderingContext2D
type Box = { l: number; t: number; w: number; h: number }
type Turn = { m: DOMMatrix; x: number; y: number }

/**
 * Viết chữ của mẫu lên canvas giống hệt trên trang: dựng mẫu trong khung ẩn, để trình duyệt xếp chữ,
 * rồi đo từng dòng và vẽ lại. Phải tải font xong trước khi gọi
 */
export function paintWords(c: Ctx, card: Card, darkText: boolean, density: number, plush: HTMLImageElement | null) {
  const host = document.createElement('div')
  host.className = 'paint-host'
  host.setAttribute('aria-hidden', 'true')
  document.body.append(host)
  const root = createRoot(host)
  try {
    flushSync(() => root.render(createElement(WordsContext.Provider, { value: { words: card.words } }, createElement(TemplateArt, { id: card.template, sender: card.sender, darkText, noLip: true }))))
    const all = [...host.querySelectorAll<HTMLElement>('[data-word]')]
    // Ghi lại góc nghiêng rồi duỗi thẳng để đo, lúc vẽ mới nghiêng lại
    const tilts = all.map((el) => {
      const list: { el: Element; m: string }[] = []
      for (let n: Element | null = el; n && n !== host; n = n.parentElement) {
        const m = getComputedStyle(n).transform
        if (m && m !== 'none') list.unshift({ el: n, m })
      }
      return list
    })
    host.classList.add('is-flat')
    const zero = host.getBoundingClientRect()
    const place = (r: DOMRect): Box => ({ l: r.left - zero.left, t: r.top - zero.top, w: r.width, h: r.height })

    if (plush) {
      const { l, t, w } = place(host.querySelector('.t13-top img')!.getBoundingClientRect())
      c.save()
      c.beginPath()
      c.arc(l + w / 2, t + w / 2, w / 2, 0, 7)
      c.fillStyle = '#ffd3dc'
      c.fill()
      c.clip()
      const side = w - 4
      const h = (side * plush.naturalHeight) / plush.naturalWidth
      c.drawImage(plush, l + 2, t + 2 - (h - side) * 0.18, side, h)
      c.restore()
    }
    all.forEach((el, i) => {
      const turns = tilts[i].map(({ el: n, m }): Turn => {
        const r = place(n.getBoundingClientRect())
        return { m: new DOMMatrix(m), x: r.l + r.w / 2, y: r.t + r.h / 2 }
      })
      c.save()
      for (const { m, x, y } of turns) {
        c.translate(x, y)
        c.transform(m.a, m.b, m.c, m.d, m.e, m.f)
        c.translate(-x, -y)
      }
      for (let n: Element | null = el; n && n !== host; n = n.parentElement) c.globalAlpha *= Number(getComputedStyle(n).opacity)
      if (el.dataset.box && el.offsetHeight) paintBox(c, el, place(el.getBoundingClientRect()), density)
      paintLines(c, el, zero, density)
      c.restore()
    })
  } finally {
    // Gỡ sau một nhịp, vì React không cho gỡ ngay giữa lúc nó đang vẽ
    setTimeout(() => { root.unmount(); host.remove() })
  }
}

const SHADOW = /(rgba?\([^)]+\)) (-?[\d.]+)px (-?[\d.]+)px ([\d.]+)px/g
const shadows = (css: string) => [...css.matchAll(SHADOW)].map(([, color, x, y, blur]) => ({ color, x: +x, y: +y, blur: +blur }))

function paintBox(c: Ctx, el: HTMLElement, { l, t, w, h }: Box, density: number) {
  const s = getComputedStyle(el)
  const most = Math.min(w, h) / 2
  const [a, b, d, e] = [s.borderTopLeftRadius, s.borderTopRightRadius, s.borderBottomRightRadius, s.borderBottomLeftRadius].map((v) => Math.min(most, parseFloat(v) || 0))
  c.save()
  c.beginPath()
  c.moveTo(l + a, t)
  c.arcTo(l + w, t, l + w, t + h, b)
  c.arcTo(l + w, t + h, l, t + h, d)
  c.arcTo(l, t + h, l, t, e)
  c.arcTo(l, t, l + w, t, a)
  c.closePath()
  const [sh] = shadows(s.boxShadow)
  if (sh) {
    c.shadowColor = sh.color
    c.shadowBlur = sh.blur * density
    c.shadowOffsetY = sh.y * density
  }
  c.fillStyle = s.backgroundColor
  c.fill()
  c.restore()
}

function paintLines(c: Ctx, el: HTMLElement, zero: DOMRect, density: number) {
  const s = getComputedStyle(el)
  c.font = `${s.fontWeight} ${s.fontSize} ${s.fontFamily}`
  c.textAlign = 'left'
  c.textBaseline = 'alphabetic'
  const m = c.measureText('Hg')
  const [up, down] = [m.fontBoundingBoxAscent, m.fontBoundingBoxDescent]

  // Trình duyệt đã ngắt dòng rồi, chỉ cần gom các chữ cái cùng độ cao
  const lines: { text: string; x: number; y: number }[] = []
  const walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT)
  const range = document.createRange()
  for (let node = walk.nextNode(); node; node = walk.nextNode()) {
    const str = node.nodeValue ?? ''
    let line: (typeof lines)[number] | null = null
    let from = 0
    for (const ch of str) {
      range.setStart(node, from)
      range.setEnd(node, (from += ch.length))
      const r = range.getBoundingClientRect()
      if (ch === '\n' || !r.height) { line = null; continue }
      const y = r.top - zero.top + (r.height * up) / (up + down)
      if (!line || Math.abs(line.y - y) > 2) {
        // Dấu cách bị dồn ở cuối dòng trước thì không mở dòng mới
        if (!ch.trim()) continue
        lines.push((line = { text: '', x: r.left - zero.left, y }))
      }
      line.text += ch
    }
  }
  const put = (dx: number, dy: number) => lines.forEach((l) => c.fillText(l.text.trimEnd(), l.x + dx, l.y + dy))
  for (const sh of shadows(s.textShadow).reverse()) {
    c.save()
    if (sh.blur) {
      c.shadowColor = sh.color
      c.shadowBlur = sh.blur * density
      c.shadowOffsetX = sh.x * density
      c.shadowOffsetY = sh.y * density
      c.fillStyle = s.color
      put(0, 0)
    } else {
      c.fillStyle = sh.color
      put(sh.x, sh.y)
    }
    c.restore()
  }
  c.fillStyle = s.color
  put(0, 0)
}
