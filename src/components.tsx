import type { ReactNode } from 'react'
import { Link } from './router'

export const BackIcon = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" aria-hidden="true">
    <path d="M15 5l-7 7 7 7" />
  </svg>
)

export function BackLink({ to }: { to: string }) {
  return (
    <Link to={to} className="back" label="Quay lại" back>
      <BackIcon />
    </Link>
  )
}

type ScreenProps = { className: string; photo?: string; backdrop?: ReactNode; back?: string; step?: string; visual: ReactNode; children: ReactNode }

export function Screen({ className, photo, backdrop, back, step, visual, children }: ScreenProps) {
  return (
    <main className={`screen ${className}`} style={photo ? { backgroundImage: `url(${photo})` } : undefined}>
      {backdrop}
      {back && <BackLink to={back} />}
      {step && <span className="step">{step}</span>}
      <div className="screen-visual">{visual}</div>
      <div className="screen-paper">
        <div className="screen-inner">{children}</div>
      </div>
    </main>
  )
}
