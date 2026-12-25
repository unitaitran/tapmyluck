import type { CSSProperties, ReactNode } from 'react'
import type { Skin } from '../card/scenes'
import './Envelope3D.css'

/** Phong bao dựng thành khối thật: thân, lưng, bốn cạnh, nắp mở được và tấm thiệp bên trong */
export function Envelope3D({ children, skin, print }: { children?: ReactNode; skin?: Skin; print?: ReactNode }) {
  return (
    <div className={`env3d${skin ? ' is-skin' : ''}`} style={skin && ({ '--base': skin.base, '--dark': skin.dark } as CSSProperties)}>
      <div className="env-back" />
      <div className="env-side is-left" />
      <div className="env-side is-right" />
      <div className="env-side is-bottom" />
      <div className="env-slip">{children}</div>
      <div className="env-front" />
      <div className="env-print">{print}</div>
      <div className="env-flap">
        <div className="env-flap-in" />
        <div className="env-flap-out" />
      </div>
    </div>
  )
}
