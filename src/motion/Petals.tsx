import { useEffect, useRef } from 'react'
import { calmMotion } from './useParallax'

type Bit = { x: number; y: number; vx: number; vy: number; size: number; angle: number; spin: number; flip: number; flipSpeed: number; color: string; gold: boolean; life: number }
const PINKS = ['#f7b9c6', '#f39ab0', '#fbd3da', '#ee8aa3']
const GOLDS = ['#f3c766', '#d9a648', '#ffe3a0', '#e0252f']
const rand = (a: number, b: number) => a + Math.random() * (b - a)
const oneOf = (list: string[]) => list[Math.floor(Math.random() * list.length)]

/** Cánh đào rơi có lật ba chiều. burst thì tung thêm nhũ vàng từ giữa ra lúc bóc bao */
export function Petals({ count = 16, burst = false, className = '' }: { count?: number; burst?: boolean; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = ref.current!
    const ctx = canvas.getContext('2d')
    if (!ctx || calmMotion()) return
    const dpr = Math.min(2, devicePixelRatio || 1)
    let w = 0
    let h = 0
    const resize = () => {
      w = canvas.clientWidth
      h = canvas.clientHeight
      canvas.width = w * dpr
      canvas.height = h * dpr
    }
    resize()
    const ro = new ResizeObserver(resize)
    ro.observe(canvas)

    const petal = (y: number): Bit => ({
      x: rand(-0.1, 1) * w, y, vx: rand(8, 26), vy: rand(26, 58), size: rand(5, 10), angle: rand(0, 6.3), spin: rand(-0.9, 0.9),
      flip: rand(0, 6.3), flipSpeed: rand(0.9, 2.4), color: oneOf(PINKS), gold: false, life: Infinity,
    })
    let bits = Array.from({ length: count }, () => petal(rand(-0.2, 1) * h))
    if (burst) {
      for (let i = 0; i < 90; i++) {
        const a = rand(0, 6.3)
        const v = rand(120, 620)
        const gold = i % 3 > 0
        bits.push({
          ...petal(h * 0.42), x: w / 2, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 180, size: rand(4, 9), spin: rand(-5, 5),
          flipSpeed: rand(4, 11), color: oneOf(gold ? GOLDS : PINKS), gold, life: rand(1.6, 3.2),
        })
      }
    }

    let last = 0
    let frame = 0
    const tick = (now: number) => {
      const dt = Math.min(0.04, last ? (now - last) / 1000 : 0.016)
      last = now
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      ctx.clearRect(0, 0, w, h)
      for (const b of bits) {
        if (b.life !== Infinity) {
          b.life -= dt
          b.vx *= 1 - 2.2 * dt
          b.vy += (150 - b.vy) * 1.8 * dt
        }
        b.x += (b.vx + Math.sin(now / 900 + b.flip) * 12) * dt
        b.y += b.vy * dt
        b.angle += b.spin * dt
        b.flip += b.flipSpeed * dt
        if (b.life === Infinity && (b.y > h + 20 || b.x > w + 30)) Object.assign(b, petal(-20))
        ctx.save()
        ctx.globalAlpha = Math.min(0.9, Math.max(0, b.life))
        ctx.translate(b.x, b.y)
        ctx.rotate(b.angle)
        ctx.scale(1, Math.cos(b.flip))
        ctx.fillStyle = b.color
        if (b.gold) ctx.fillRect(-b.size / 2, -b.size / 3, b.size, b.size * 0.66)
        else {
          const s = b.size
          ctx.beginPath()
          ctx.moveTo(-s, 0)
          ctx.bezierCurveTo(-s * 0.4, -s * 0.95, s * 0.8, -s * 0.75, s, -s * 0.12)
          ctx.lineTo(s * 0.78, 0)
          ctx.lineTo(s, s * 0.12)
          ctx.bezierCurveTo(s * 0.8, s * 0.75, -s * 0.4, s * 0.95, -s, 0)
          ctx.fill()
        }
        ctx.restore()
      }
      bits = bits.filter((b) => b.life > 0)
      frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => {
      cancelAnimationFrame(frame)
      ro.disconnect()
    }
  }, [count, burst])

  return <canvas ref={ref} className={`petals ${className}`} aria-hidden="true" />
}
