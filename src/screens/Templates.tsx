import { useEffect, useState } from 'react'
import { flushSync } from 'react-dom'
import { TEMPLATES, TEMPLATE_IDS, newCard, type Card, type TemplateId } from '../card/data'
import { CardView } from '../card/CardView'
import { BackLink } from '../components'
import { Petals } from '../motion/Petals'
import { useParallax } from '../motion/useParallax'
import { navigate } from '../router'
import './Templates.css'

const FILTERS = [
  { id: 'tat-ca', name: 'Tất cả', show: () => true },
  { id: 'qr', name: 'Có mã QR', show: (t: TemplateId) => TEMPLATES[t].hasQr },
  { id: 'chuc', name: 'Chỉ lời chúc', show: (t: TemplateId) => t === 'T0' || !TEMPLATES[t].hasQr },
]
const SAMPLES = Object.fromEntries(TEMPLATE_IDS.map((id) => [id, newCard(id)])) as Record<TemplateId, Card>
// Tấm "Tự thiết kế" bày vài món cho dễ hình dung, chọn vào thì thiệp trống
SAMPLES.T0 = {
  ...newCard('T0', undefined, false),
  stickers: [
    { id: 1, kind: 'text', text: 'Thiệp của\nriêng bạn', font: 'phudu', color: 'red', x: 195, y: 112, w: 270, r: -4 },
    { id: 2, kind: 'debong', x: 195, y: 318, w: 170, r: 0 },
    { id: 3, kind: 'dao', x: 70, y: 236, w: 130, r: -14 },
    { id: 4, kind: 'lantern', x: 330, y: 226, w: 84, r: 8 },
    { id: 5, kind: 'banhchung', x: 70, y: 444, w: 100, r: -10 },
    { id: 6, kind: 'quat', x: 326, y: 440, w: 96, r: 9 },
  ],
}

export function Templates({ card, setCard }: { card: Card; setCard: (c: Card) => void }) {
  const [filter, setFilter] = useState(() => {
    const want = new URLSearchParams(location.search).get('loai')
    return FILTERS.find((f) => f.id === want) ?? FILTERS[0]
  })
  const [picked, setPicked] = useState<TemplateId>(card.template)
  const room = useParallax<HTMLDivElement>()

  // Thiệp ngoài màn hình thì tạm cất phần ruột, máy yếu mới cuộn mượt được
  useEffect(() => {
    const io = new IntersectionObserver((list) => list.forEach((e) => e.target.classList.toggle('is-off', !e.isIntersecting)), { rootMargin: '120px 0px' })
    room.current?.querySelectorAll('.tpl').forEach((el) => io.observe(el))
    return () => io.disconnect()
  }, [filter, room])

  // Chạm vào mẫu là đi tiếp luôn
  const use = (id: TemplateId) => {
    // Chọn lại đúng mẫu đang làm thì giữ nguyên phần đã trang trí
    const withQr = id === 'T0' ? filter.id !== 'chuc' : TEMPLATES[id].hasQr
    const next = id === card.template && withQr === card.withQr ? card : newCard(id, card, withQr)
    flushSync(() => {
      setPicked(id)
      setCard(next)
    })
    navigate(next.withQr ? '/qr' : '/trang-tri')
  }

  return (
    <main className="tpls">
      <BackLink to="/" />
      <div className="tpls-head">
        <h1>Chọn mẫu thiệp</h1>
        <div className="tpls-filters">
          {FILTERS.map((f) => (
            <button key={f.id} type="button" aria-pressed={f === filter} onClick={() => setFilter(f)}>{f.name}</button>
          ))}
        </div>
      </div>
      <div className="tpls-list" ref={room}>
        {TEMPLATE_IDS.filter(filter.show).map((id, i) => (
          <button key={id} type="button" className="tpl is-off" aria-label={`Dùng mẫu ${TEMPLATES[id].name}`} style={{ animationDelay: `${i * 70}ms` }} onClick={() => use(id)}>
            <span className="tpl-lift">
              <CardView card={SAMPLES[id]} live lazy className={`tilt${picked === id ? ' is-shared' : ''}`} />
            </span>
            {TEMPLATES[id].name}
          </button>
        ))}
      </div>
      <Petals count={12} />
    </main>
  )
}
