import { createContext, createElement, useContext, useLayoutEffect, useRef, type CSSProperties, type KeyboardEvent } from 'react'

export const WORD_MAX = 80
/** Một dòng chữ có sẵn trên thiệp mà khách sửa được. base là chữ gốc của mẫu */
export type Word = { k: string; base: string; text: string; max: number }
type Edit = { picked: string | null; onPick: (w: Word) => void }
export const WordsContext = createContext<{ words: Record<string, string>; edit?: Edit }>({ words: {} })

/** Thuộc tính để màn trang trí biết đây là chữ bấm vào sửa được */
export function useWord(w: Word) {
  const { edit } = useContext(WordsContext)
  if (!edit) return { 'data-word': w.k }
  return {
    'data-word': w.k,
    'data-base': w.base,
    'data-text': w.text,
    'data-max': w.max,
    'data-picked': edit.picked === w.k || undefined,
    role: 'button',
    tabIndex: 0,
    'aria-label': `Sửa chữ: ${w.text || 'đang trống'}`,
    onKeyDown: (e: KeyboardEvent) => {
      if (e.key !== 'Enter' && e.key !== ' ') return
      e.preventDefault()
      edit.onPick(w)
    },
  }
}

type Props = {
  as?: 'h2' | 'p' | 'b' | 'strong' | 'span' | 'div' | 'dt' | 'dd' | 'small'
  k: string
  base: string
  max?: number
  /** Số dòng được chiếm ở cỡ chữ gốc, dài hơn thì chữ nhỏ lại */
  lines?: number
  /** Mỗi từ một dòng, như câu đối */
  split?: boolean
  /** Nền của khung co theo chữ, như bong bóng chat */
  box?: boolean
  /** Chữ gốc là tên khách nên cũng có thể quá dài */
  fluid?: boolean
  className?: string
  style?: CSSProperties
}

export function Words({ as = 'span', k, base, max = 40, lines, split, box, fluid, className, style }: Props) {
  const { words, edit } = useContext(WordsContext)
  const written = words[k] ?? base
  const text = written.trim() ? written : ''
  const attrs = useWord({ k, base, text, max })
  const ref = useRef<HTMLElement>(null)

  // Chữ khách viết dài thì tự nhỏ lại cho vừa chỗ cũ
  useLayoutEffect(() => {
    const el = ref.current!
    const fit = () => {
      el.style.fontSize = ''
      if (text === base && !fluid) return
      const s = getComputedStyle(el)
      const size = parseFloat(s.fontSize)
      const room = split ? el.clientHeight : (lines ?? base.split('\n').length) * (parseFloat(s.lineHeight) || size * 1.45) * 1.08 + parseFloat(s.paddingTop) + parseFloat(s.paddingBottom)
      for (let z = 1; z > 0.35; z *= 0.97) {
        el.style.fontSize = z === 1 ? '' : `${size * z}px`
        if (el.scrollHeight <= room + 1 && el.scrollWidth <= el.clientWidth + 1) return
      }
    }
    fit()
    // Font tải xong thì bề rộng chữ đổi, đo lại
    let alive = true
    document.fonts?.ready.then(() => alive && fit())
    return () => { alive = false }
  }, [text, base, fluid, lines, split])

  const shown = split ? text.split(/\s+/).filter(Boolean).map((w, i) => <span key={i}>{w}</span>) : text || (edit ? <i className="word-empty">Chữ ở đây</i> : '')
  return createElement(as, { ref, className, style: split ? style : { whiteSpace: 'pre-line', ...style }, 'data-box': box || undefined, ...attrs }, shown)
}
