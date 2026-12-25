import { useEffect, useRef, type ReactNode } from 'react'
import { useBackClose } from '../lib/useBackClose'
import './Sheet.css'

/** Hộp hỏi lại, trượt lên từ mép dưới. Bấm ra ngoài, Escape hoặc nút lùi đều đóng */
export function Sheet({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const box = useRef<HTMLDivElement>(null)
  useBackClose(true, onClose)
  useEffect(() => {
    const before = document.activeElement as HTMLElement | null
    box.current?.focus()
    return () => before?.focus?.({ preventScroll: true })
  }, [])
  return (
    <div className="sheet" onClick={(e) => e.target === e.currentTarget && onClose()} onKeyDown={(e) => e.key === 'Escape' && onClose()}>
      <div ref={box} className="sheet-box" role="dialog" aria-modal="true" aria-label={title} tabIndex={-1}>
        <h2>{title}</h2>
        {children}
      </div>
    </div>
  )
}
