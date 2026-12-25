import { useEffect, useRef } from 'react'
import { calmMotion } from '../motion/useParallax'
import { CARD_H as H, CARD_W as W, type EffectId } from './data'

export type Bit = { x: number; y: number; vx: number; vy: number; s: number; a: number; spin: number; f: number; fs: number; c: string; life: number; max: number }
const rand = (a: number, b: number) => a + Math.random() * (b - a)
const oneOf = <T,>(l: readonly T[]) => l[Math.floor(Math.random() * l.length)]

const PINK = ['#f7b9c6', '#f39ab0', '#fbd3da']
const HEART = ['#f0567f', '#ff8fab', '#e0252f', '#ffc2d1']
const PARTY = ['#e0252f', '#f3c766', '#f39ab0', '#2f9e6b', '#ffffff', '#ff9f45']
const FIRE = ['#ffd774', '#ff6b5e', '#ff9ecb', '#9be8c1', '#fff2c9']

const sprites = new Map<string, HTMLImageElement>()
export function sprite(name: string) {
  let img = sprites.get(name)
  if (!img) {
    img = new Image()
    img.src = `/img/s_${name}.webp`
    sprites.set(name, img)
  }
  return img
}

const COUNT: Record<Exclude<EffectId, 'none' | 'fireworks'>, number> = { petals: 20, mai: 14, lixi: 10, hearts: 16, gold: 46, lanterns: 9, confetti: 40 }
const RISE = ['hearts', 'lanterns']

function spawn(e: EffectId, anywhere: boolean): Bit {
  const up = RISE.includes(e)
  const y = anywhere ? rand(0, H) : up ? H + 30 : -30
  const b: Bit = { x: rand(0, W), y, vx: rand(-8, 14), vy: rand(26, 54), s: rand(6, 11), a: rand(0, 6.3), spin: rand(-0.9, 0.9), f: rand(0, 6.3), fs: rand(0.8, 2.2), c: oneOf(PINK), life: 1, max: 1 }
  if (e === 'mai') Object.assign(b, { s: rand(18, 32), vy: rand(24, 46) })
  if (e === 'lixi') Object.assign(b, { s: rand(26, 44), vy: rand(34, 64), a: rand(-0.4, 0.4), spin: rand(-0.5, 0.5) })
  if (e === 'hearts') Object.assign(b, { s: rand(7, 15), vy: rand(-50, -24), a: rand(-0.3, 0.3), spin: 0, c: oneOf(HEART) })
  if (e === 'lanterns') Object.assign(b, { s: rand(20, 46), vy: 0, a: 0, spin: 0 })
  if (e === 'lanterns') b.vy = -b.s * 0.55
  if (e === 'gold') Object.assign(b, { s: rand(1.2, 3.4), vy: rand(6, 24), vx: rand(-5, 5), c: oneOf(['#ffe3a0', '#f3c766', '#d9a648']) })
  if (e === 'confetti') Object.assign(b, { s: rand(6, 10), vy: rand(44, 92), spin: rand(-3, 3), fs: rand(3, 8), c: oneOf(PARTY) })
  return b
}

export function draw(c: CanvasRenderingContext2D, e: EffectId, b: Bit) {
  c.save()
  c.translate(b.x, b.y)
  c.rotate(b.a)
  c.fillStyle = b.c
  const s = b.s
  if (e === 'mai' || e === 'lixi' || e === 'lanterns') {
    const img = sprite(e === 'mai' ? 'hoamai' : e === 'lixi' ? 'lixi' : 'lantern')
    if (img.complete && img.naturalWidth) {
      if (e === 'lanterns') {
        const g = c.createRadialGradient(0, 0, 0, 0, 0, s)
        g.addColorStop(0, 'rgba(255,190,90,.55)')
        g.addColorStop(1, 'rgba(255,190,90,0)')
        c.fillStyle = g
        c.fillRect(-s, -s, s * 2, s * 2)
        c.rotate(Math.sin(b.f) * 0.12)
      } else c.scale(e === 'lixi' ? Math.cos(b.f) : 1, 1)
      const h = (s * img.naturalHeight) / img.naturalWidth
      c.drawImage(img, -s / 2, -h / 2, s, h)
    }
  } else if (e === 'hearts') {
    const k = s * (1 + Math.sin(b.f * 2) * 0.08)
    c.globalAlpha = Math.min(0.9, b.y / 90)
    c.beginPath()
    c.moveTo(0, k)
    c.bezierCurveTo(-k * 1.7, -k * 0.2, -k * 0.8, -k * 1.4, 0, -k * 0.45)
    c.bezierCurveTo(k * 0.8, -k * 1.4, k * 1.7, -k * 0.2, 0, k)
    c.fill()
  } else if (e === 'gold') {
    c.globalAlpha = 0.25 + 0.75 * Math.abs(Math.sin(b.f))
    const k = s * (0.8 + 0.9 * Math.abs(Math.sin(b.f)))
    c.beginPath()
    c.moveTo(0, -k * 1.6)
    c.quadraticCurveTo(0, 0, k * 1.6, 0)
    c.quadraticCurveTo(0, 0, 0, k * 1.6)
    c.quadraticCurveTo(0, 0, -k * 1.6, 0)
    c.quadraticCurveTo(0, 0, 0, -k * 1.6)
    c.fill()
  } else if (e === 'confetti') {
    c.scale(1, Math.cos(b.f))
    c.fillRect(-s / 2, -s / 3, s, s * 0.6)
  } else {
    c.scale(1, Math.cos(b.f))
    c.beginPath()
    c.moveTo(-s, 0)
    c.bezierCurveTo(-s * 0.4, -s * 0.95, s * 0.8, -s * 0.75, s, 0)
    c.bezierCurveTo(s * 0.8, s * 0.75, -s * 0.4, s * 0.95, -s, 0)
    c.fill()
  }
  c.restore()
}

/** Hiệu ứng động của thiệp. Luôn nằm dưới thẻ QR nên không cản việc quét mã */
export function EffectLayer({ effect, scale }: { effect: EffectId; scale: number }) {
  const ref = useRef<HTMLCanvasElement>(null)
  // Thiệp thu nhỏ ở màn chọn mẫu thì vẽ thưa hơn cho nhẹ máy
  const small = scale < 0.7
  const density = Math.min(2, Math.max(0.5, Math.ceil(scale * Math.min(2, devicePixelRatio || 1) * 2) / 2))

  useEffect(() => {
    const canvas = ref.current
    const c = canvas?.getContext('2d')
    if (!canvas || !c || effect === 'none' || calmMotion()) return
    canvas.width = W * density
    canvas.height = H * density
    let bits: Bit[] = effect === 'fireworks' ? [] : Array.from({ length: Math.ceil(COUNT[effect] * (small ? 0.6 : 1)) }, () => spawn(effect, true))
    let nextShot = 0
    let frame = 0
    let last = 0
    let seen = true

    const shoot = () => {
      const x = rand(60, W - 60)
      const y = rand(50, 210)
      const color = oneOf(FIRE)
      const power = rand(70, 130)
      for (let i = 0; i < 34; i++) {
        const a = (i / 34) * 6.283 + rand(-0.06, 0.06)
        const v = power * (i % 3 ? rand(0.8, 1.05) : 0.5)
        const max = rand(1, 1.7)
        bits.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, s: rand(1.4, 2.4), a: 0, spin: 0, f: 0, fs: 0, c: i % 5 ? color : '#fff', life: max, max })
      }
    }

    const tick = (now: number) => {
      frame = requestAnimationFrame(tick)
      if (!seen || (small && now - last < 45)) return
      const dt = Math.min(0.06, last ? (now - last) / 1000 : 0.016)
      last = now
      c.setTransform(density, 0, 0, density, 0, 0)
      c.clearRect(0, 0, W, H)
      if (effect === 'fireworks') {
        if (now > nextShot) {
          shoot()
          nextShot = now + rand(550, 1300)
        }
        c.lineCap = 'round'
        for (const b of bits) {
          b.life -= dt
          b.vx *= 1 - 1.5 * dt
          b.vy = b.vy * (1 - 1.5 * dt) + 34 * dt
          b.x += b.vx * dt
          b.y += b.vy * dt
          c.globalAlpha = Math.max(0, b.life / b.max)
          c.strokeStyle = b.c
          c.lineWidth = b.s
          c.beginPath()
          c.moveTo(b.x, b.y)
          c.lineTo(b.x - b.vx * 0.09, b.y - b.vy * 0.09)
          c.stroke()
        }
        c.globalAlpha = 1
        bits = bits.filter((b) => b.life > 0)
        return
      }
      for (const b of bits) {
        b.x += (b.vx + Math.sin(now / 1000 + b.f) * 10) * dt
        b.y += b.vy * dt
        b.a += b.spin * dt
        b.f += b.fs * dt
        if (b.y > H + 40 || b.y < -50) Object.assign(b, spawn(effect, false))
        if (b.x > W + 30) b.x = -25
        if (b.x < -30) b.x = W + 25
        draw(c, effect, b)
      }
    }
    const io = new IntersectionObserver(([e]) => { seen = e.isIntersecting })
    io.observe(canvas)
    frame = requestAnimationFrame(tick)
    return () => {
      cancelAnimationFrame(frame)
      io.disconnect()
    }
  }, [effect, density, small])

  return effect === 'none' ? null : <canvas ref={ref} className="card-effect" aria-hidden="true" />
}
