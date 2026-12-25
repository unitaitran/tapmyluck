import { useMemo } from 'react'
import { qrPath } from '../lib/qrPath'

export function QrCode({ text, size, label }: { text: string; size: number; label: string }) {
  const { size: n, d } = useMemo(() => qrPath(text), [text])
  return (
    <svg viewBox={`0 0 ${n} ${n}`} width={size} height={size} role="img" aria-label={label} shapeRendering="crispEdges">
      <path d={d} fill="#000" />
    </svg>
  )
}
