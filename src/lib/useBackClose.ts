import { useEffect, useRef } from 'react'

/** Nút lùi của điện thoại đóng lớp đang mở, thay vì rời cả màn */
export function useBackClose(open: boolean, close: () => void) {
  const latest = useRef(close)
  useEffect(() => { latest.current = close })
  useEffect(() => {
    if (!open) return
    let pushed = false
    const onPop = () => {
      pushed = false
      latest.current()
    }
    const t = setTimeout(() => {
      history.pushState({ layer: true }, '')
      pushed = true
      window.addEventListener('popstate', onPop)
    })
    return () => {
      clearTimeout(t)
      window.removeEventListener('popstate', onPop)
      // Đóng bằng nút trên màn hình thì gỡ luôn bước vừa thêm
      if (pushed && history.state?.layer) history.back()
    }
  }, [open])
}
