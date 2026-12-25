import { useSyncExternalStore, type MouseEvent, type ReactNode } from 'react'
import { flushSync } from 'react-dom'
import { calmMotion } from './motion/useParallax'

const subscribe = (cb: () => void) => {
  window.addEventListener('popstate', cb)
  return () => window.removeEventListener('popstate', cb)
}

export const usePath = () => useSyncExternalStore(subscribe, () => window.location.pathname)

// Mọi trình duyệt trên iPhone đều dùng nhân Safari. Nhân này sập cả trang khi chuyển cảnh
// sang màn có nhiều thiệp động, nên ở đó chỉ cho màn mới hiện dần.
const isSafari = /AppleWebKit/.test(navigator.userAgent) && !/Chrome|Chromium|Android/.test(navigator.userAgent)

/** Đổi màn có hiệu ứng, trình duyệt không hỗ trợ thì màn mới hiện dần */
export function transition(update: () => void, back = false) {
  if (calmMotion()) return update()
  if (!document.startViewTransition || isSafari) {
    flushSync(update)
    document.querySelector('main')?.animate?.([{ opacity: 0 }, { opacity: 1 }], { duration: 260, easing: 'ease-out' })
    return
  }
  document.documentElement.dataset.nav = back ? 'back' : ''
  const t = document.startViewTransition(() => flushSync(update))
  // Bấm nhanh hai lần thì lần trước bị bỏ, không phải lỗi
  t.ready.catch(() => {})
  t.finished.catch(() => {})
}

export function navigate(to: string, back = false) {
  transition(() => {
    window.history.pushState(null, '', to)
    window.dispatchEvent(new PopStateEvent('popstate'))
    window.scrollTo(0, 0)
  }, back)
}

type LinkProps = { to: string; className?: string; label?: string; back?: boolean; children: ReactNode }

export function Link({ to, className, label, back, children }: LinkProps) {
  const onClick = (e: MouseEvent) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return
    e.preventDefault()
    navigate(to, back)
  }
  return (
    <a href={to} className={className} aria-label={label} onClick={onClick}>
      {children}
    </a>
  )
}
