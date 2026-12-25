import { lazy, Suspense, useEffect, useMemo } from 'react'
import { lookOf } from './card/data'
import { useCard } from './card/useCard'
import { readAddress, savedLink } from './lib/cardLink'
import { usePath } from './router'
import { Decorate } from './screens/Decorate'
import { Home } from './screens/Home'
import { Privacy } from './screens/Privacy'
import { QrUpload } from './screens/QrUpload'
import { Receive } from './screens/Receive'
import { Share } from './screens/Share'
import { Templates } from './screens/Templates'
import { Wish } from './screens/Wish'

// Chỉ dùng để vẽ ảnh link và ảnh story, không có trong bản đưa lên mạng
const Shot = import.meta.env.DEV ? lazy(() => import('./screens/Shot')) : null

export function App() {
  const path = usePath()
  const { card, setCard, hasDraft, clearDraft } = useCard()
  const address = useMemo(() => readAddress(path, location.hash), [path])
  const props = { card, setCard }

  // Tải sẵn hình của các màn sau để chuyển màn không bị giật
  useEffect(() => {
    const t = setTimeout(() => {
      for (const f of ['day2.webp', 'day3.webp', 'redpaper.webp', 't_day.webp', 't_lacquer.webp', 't_foil.webp', 't_plush.webp', 'plush.webp', 'plushpaws.webp']) new Image().src = `/img/${f}`
    }, 1200)
    return () => clearTimeout(t)
  }, [])

  if (Shot && path.startsWith('/ve-anh/')) return <Suspense><Shot path={path} /></Suspense>
  if (address) return <Receive address={address} />
  if (path === '/rieng-tu') return <Privacy />
  if (path === '/mau') return <Templates {...props} />
  if (!['/qr', '/trang-tri', '/loi-chuc', '/xong'].includes(path)) return <Home hasDraft={hasDraft} clearDraft={clearDraft} />
  // Mẫu có mã thì phải có mã mới đi tiếp được
  if (path === '/qr' || (card.withQr && !card.qr && lookOf(card).slot)) return <QrUpload {...props} />
  if (path === '/trang-tri') return <Decorate {...props} />
  const link = path === '/xong' ? savedLink(card) : null
  return link ? <Share card={card} link={link} /> : <Wish {...props} />
}
