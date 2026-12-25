import { useEffect, useRef } from 'react'
import type { EffectId, TemplateId } from '../card/data'
import { draw, sprite } from '../card/EffectLayer'
import { Scaled } from '../card/Scaled'
import { SCENES, type Who } from '../card/scenes'
import { BagScene, SceneBack } from '../motion/BagScene'
import './ShotGif.css'

const W = 390
const H = 520
const TURN = Math.PI * 2

/** Đỉnh đầu nhân vật và đáy phong bao trong khung cảnh 390x744 */
const SPAN: Record<Who | 'none', [number, number]> = { plush: [70, 598], lion: [79, 618], wgoat: [47, 544], boy: [105, 598], girl: [105, 598], none: [168, 562] }

/** Hình bay phải nối vòng khít: mỗi cột là một chuỗi hình giống nhau, hết một vòng thì hình này tới đúng chỗ hình kế */
const FLOW: Record<Exclude<EffectId, 'none' | 'fireworks'>, { cols: number; rows: number; size: [number, number]; up?: boolean; colors: string[] }> = {
  petals: { cols: 6, rows: 3, size: [7, 11], colors: ['#f7b9c6', '#f39ab0', '#fbd3da'] },
  mai: { cols: 5, rows: 3, size: [20, 32], colors: [''] },
  lixi: { cols: 5, rows: 3, size: [28, 42], colors: [''] },
  hearts: { cols: 6, rows: 3, size: [8, 15], up: true, colors: ['#f0567f', '#ff8fab', '#e0252f'] },
  gold: { cols: 9, rows: 3, size: [1.6, 3.2], colors: ['#ffe3a0', '#f3c766'] },
  lanterns: { cols: 4, rows: 3, size: [24, 40], up: true, colors: [''] },
  confetti: { cols: 8, rows: 4, size: [8, 12], colors: ['#ffd774', '#ffb84d', '#f39ab0', '#2f9e6b', '#ffffff'] },
}
const mod = (v: number) => v - Math.floor(v)
/** Số giả ngẫu nhiên cố định, để vẽ lại vẫn ra đúng ảnh cũ */
const seed = (n: number) => mod(Math.sin(n * 127.1 + 11.7) * 43758.5453)

function paint(c: CanvasRenderingContext2D, effect: EffectId, t: number) {
  c.clearRect(0, 0, W, H)
  if (effect === 'fireworks') {
    ;[[66, 150, 0, '#ffd774'], [326, 140, 0.34, '#ff9ecb'], [340, 300, 0.67, '#9be8c1'], [48, 320, 0.5, '#ff6b5e']].forEach(([x, y, at, color], n) => {
      const age = mod(t - (at as number)) / 0.6
      if (age >= 1) return
      c.lineCap = 'round'
      c.globalAlpha = Math.min(1, 1.7 * (1 - age))
      for (let i = 0; i < 30; i++) {
        const a = (i / 30) * TURN + n
        const far = (i % 3 ? 92 : 52) * (1 - (1 - age) ** 2.4)
        const near = Math.max(0, far - 18 * (1 - age))
        const drop = 26 * age * age
        c.strokeStyle = i % 5 ? (color as string) : '#fff'
        c.lineWidth = 3.2
        c.beginPath()
        c.moveTo((x as number) + Math.cos(a) * near, (y as number) + Math.sin(a) * near + drop)
        c.lineTo((x as number) + Math.cos(a) * far, (y as number) + Math.sin(a) * far + drop)
        c.stroke()
      }
    })
    c.globalAlpha = 1
    return
  }
  if (effect === 'none') return
  const { cols, rows, size, up, colors } = FLOW[effect]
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

/** Một khung của ảnh động. Script scripts/anh-dong.mjs gọi window.gifFrame(t) với t từ 0 tới 1 rồi chụp */
export function ShotGif({ id }: { id: TemplateId }) {
  const scene = SCENES[id]
  const canvas = useRef<HTMLCanvasElement>(null)
  const chat = scene.extra === 'chat'
  const [head, foot] = chat ? [74, 562] : SPAN[scene.who ?? 'none']
  const zoom = (488 - 82) / (foot - head)
  const effect: EffectId = chat ? 'hearts' : scene.effect === 'none' ? 'petals' : scene.effect

  useEffect(() => {
    const c = canvas.current!.getContext('2d')!
    c.scale(2, 2)
    const pics = effect === 'mai' ? ['hoamai'] : effect === 'lixi' ? ['lixi'] : effect === 'lanterns' ? ['lantern'] : []
    const ready = Promise.all(pics.map((n) => sprite(n).decode()))
    Object.assign(window, {
      gifFrame: async (t: number) => {
        await ready
        paint(c, effect, t)
        for (const a of document.getAnimations()) {
          a.pause()
          const { duration, delay = 0, iterations } = a.effect!.getComputedTiming()
          // Hoạt hình lặp thì chạy đúng một vòng, hoạt hình một lần thì chạy theo giây thật
          a.currentTime = iterations === Infinity ? Number(duration) * (2 + t) + Math.max(0, delay) : t * 3000
        }
      },
    })
  }, [effect])

  return (
    <div className={`shot is-gif has-fig-${scene.who ?? 'none'}${scene.light ? ' is-light' : ''}`}>
      <SceneBack scene={scene} />
      <canvas ref={canvas} width={W * 2} height={H * 2} />
      <Scaled w={390} h={744} style={{ position: 'absolute', left: '50%', transform: 'translateX(-50%)', width: 390 * zoom, top: 82 - head * zoom }}>
        {(scale) => <BagScene scene={scene} scale={scale}><div className="gif-slip">Có lộc nè!</div></BagScene>}
      </Scaled>
      <h1>Gửi bạn bao lộc</h1>
      <p className="gif-call"><span>Bấm link là bóc</span></p>
    </div>
  )
}
