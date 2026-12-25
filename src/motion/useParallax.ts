import { useEffect, useRef } from 'react'

const clamp = (v: number) => Math.max(-1, Math.min(1, v))
export const calmMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches

/**
 * Đặt --px, --py (từ -1 đến 1) lên phần tử theo chuột hoặc độ nghiêng điện thoại.
 * Không có cả hai thì tự đung đưa nhẹ, để hình lúc nào cũng có chiều sâu.
 */
export function useParallax<T extends HTMLElement>() {
  const ref = useRef<T>(null)
  useEffect(() => {
    const el = ref.current
    if (!el || calmMotion()) return
    let frame = 0
    let x = 0
    let y = 0
    let want: { x: number; y: number; at: number } | null = null

    const onMouse = (e: PointerEvent) => {
      if (e.pointerType === 'mouse') want = { x: clamp((e.clientX / innerWidth) * 2 - 1), y: clamp((e.clientY / innerHeight) * 2 - 1), at: performance.now() }
    }
    const onTilt = (e: DeviceOrientationEvent) => {
      if (e.gamma !== null && e.beta !== null) want = { x: clamp(e.gamma / 28), y: clamp((e.beta - 45) / 32), at: performance.now() }
    }
    const tick = (t: number) => {
      // Đứng yên một lúc thì quay lại đung đưa
      const live = want && t - want.at < 2500 ? want : { x: Math.sin(t / 1500) * 0.6, y: Math.cos(t / 2100) * 0.45 }
      x += (live.x - x) * 0.06
      y += (live.y - y) * 0.06
      el.style.setProperty('--px', x.toFixed(3))
      el.style.setProperty('--py', y.toFixed(3))
      frame = requestAnimationFrame(tick)
    }
    addEventListener('pointermove', onMouse, { passive: true })
    addEventListener('deviceorientation', onTilt)
    frame = requestAnimationFrame(tick)
    return () => {
      cancelAnimationFrame(frame)
      removeEventListener('pointermove', onMouse)
      removeEventListener('deviceorientation', onTilt)
    }
  }, [])
  return ref
}
