import type { ReactNode } from 'react'
import { SHAPES, type ShapeId } from './data'

const mask = (d: string) => `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><path d="${d}"/></svg>`)}")`
const MASKS = Object.fromEntries(Object.entries(SHAPES).map(([id, s]) => [id, mask(s.d)])) as Record<ShapeId, string>

export const maskStyle = (image: string) => ({ maskImage: image, WebkitMaskImage: image })

/** Ảnh cắt theo hình, viền trắng như sticker */
export function PhotoCut({ shape, children }: { shape: ShapeId; children: ReactNode }) {
  return (
    <i className="cut">
      <svg viewBox="0 0 100 100" aria-hidden="true"><path d={SHAPES[shape].d} fill="#fff" stroke="#fff" strokeWidth="9" strokeLinejoin="round" /></svg>
      <i className="cut-in" style={maskStyle(MASKS[shape])}>{children}</i>
    </i>
  )
}
