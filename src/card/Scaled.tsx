import { useLayoutEffect, useRef, useState, type HTMLAttributes, type ReactNode } from 'react'

type Props = Omit<HTMLAttributes<HTMLDivElement>, 'children'> & {
  w: number
  h: number
  children: ReactNode | ((scale: number) => ReactNode)
}

/** Vẽ theo toạ độ gốc của mockup rồi co cho vừa bề rộng ô chứa */
export function Scaled({ w, h, children, style, ...rest }: Props) {
  const outer = useRef<HTMLDivElement>(null)
  const [scale, setScale] = useState(1)
  useLayoutEffect(() => {
    const el = outer.current!
    const measure = () => setScale(el.clientWidth / w)
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    return () => ro.disconnect()
  }, [w])
  return (
    <div ref={outer} style={{ position: 'relative', aspectRatio: `${w} / ${h}`, ...style }} {...rest}>
      <div style={{ position: 'absolute', left: 0, top: 0, width: w, height: h, transform: `scale(${scale})`, transformOrigin: '0 0' }}>
        {typeof children === 'function' ? children(scale) : children}
      </div>
    </div>
  )
}
