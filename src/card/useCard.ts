import { useCallback, useEffect, useRef, useState } from 'react'
import { parseCard } from '../lib/parseCard'
import { store } from '../lib/store'
import { newCard, type Card } from './data'

// Đổi số này khi cấu trúc thiệp thay đổi
const KEY = 'openmyluck-draft-3'
const KEEP = 24 * 3600_000

function load(): Card | null {
  const saved = store.get<{ at: number; card: unknown }>(KEY)
  const age = Date.now() - (saved?.at ?? 0)
  const card = saved && age >= 0 && age < KEEP ? parseCard(saved.card) : null
  if (saved && !card) store.drop(KEY)
  return card
}

/** Bản nháp nằm trên máy khách 24 giờ kể từ lần sửa cuối, lỡ đóng tab vẫn làm tiếp được */
export function useCard() {
  const [first] = useState(() => {
    const saved = load()
    return { saved, card: saved ?? newCard('T1') }
  })
  const [card, setCard] = useState(first.card)
  // Thiệp chưa đụng tới thì không lưu
  const untouched = useRef(first.card)
  const [hasDraft, setHasDraft] = useState(!!first.saved)

  useEffect(() => {
    if (card === untouched.current) return
    setHasDraft(true)
    const save = () => store.set(KEY, { at: Date.now(), card })
    const t = setTimeout(save, 200)
    // Thoát ra app ngân hàng thì lưu ngay, trình duyệt trong app có thể bị tắt luôn
    addEventListener('pagehide', save)
    return () => {
      clearTimeout(t)
      removeEventListener('pagehide', save)
    }
  }, [card])

  const clearDraft = useCallback(() => {
    store.drop(KEY)
    untouched.current = newCard('T1')
    setCard(untouched.current)
    setHasDraft(false)
  }, [])

  return { card, setCard, hasDraft, clearDraft }
}
