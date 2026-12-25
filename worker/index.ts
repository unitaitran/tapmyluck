import { CODE, pick, unlock } from '../shared/code'
import { bagTitle, cleanName } from '../shared/name'

interface Env {
  ASSETS: Fetcher
  DB: D1Database
  SAVE_LIMIT: RateLimit
}

// Đủ cho một ảnh mặt nhỏ nằm trong thiệp
const MAX_DATA = 64_000
const DAY = 86_400_000
// Hết ngày 28/2/2027, sau Rằm tháng Giêng một tuần
const SEASON_END = Date.parse('2027-03-01T00:00:00+07:00')
/** Mẫu thiệp T0 tới T17, mỗi mẫu có ảnh xem trước riêng trong public/og */
const LOOK = /^T(\d|1[0-7])$/
/** Mã xoá, và khoá thiệp của link kiểu cũ: 16 byte viết dạng base64url */
const SECRET = /^[\w-]{22}$/
const REASONS = ['anh', 'lua', 'xau']
const MAX_REPORTS = 10
const ID = /^[A-Za-z0-9]{10}$/

const json = (body: unknown, status = 200) =>
  Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } })

const newId = () => pick(10, (n) => crypto.getRandomValues(new Uint8Array(n)))

async function hash(text: string) {
  const sum = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text))
  return [...new Uint8Array(sum)].map((b) => b.toString(16).padStart(2, '0')).join('')
}

async function allowed(req: Request, env: Env, kind: string) {
  const ip = req.headers.get('CF-Connecting-IP') ?? 'local'
  return (await env.SAVE_LIMIT.limit({ key: kind + ip })).success
}

async function saveCard(req: Request, env: Env) {
  if (!(await allowed(req, env, ''))) return json({ error: 'busy' }, 429)

  if (Number(req.headers.get('Content-Length') ?? 0) > MAX_DATA + 1000) return json({ error: 'too-big' }, 413)
  const body = (await req.json().catch(() => null)) as { name?: unknown; data?: unknown; look?: unknown; del?: unknown; id?: unknown } | null
  const { name, data, look, del, id: want } = body ?? {}
  if (typeof name !== 'string' || name.length > 200 || typeof data !== 'string') return json({ error: 'bad' }, 400)
  if (data.length < 40 || data.length > MAX_DATA || !/^[\w-]+$/.test(data)) return json({ error: 'bad' }, 400)

  // Link ngắn: máy khách tự tính id từ mã trong link. Trang cũ còn mở thì chưa gửi id
  const id = typeof want === 'string' && ID.test(want) ? want : newId()
  const expires = Math.max(SEASON_END, Date.now() + 7 * DAY)
  const saved = await env.DB.prepare('INSERT INTO cards (id, name, data, expires, look, del) VALUES (?, ?, ?, ?, ?, ?) ON CONFLICT (id) DO NOTHING')
    .bind(id, cleanName(name), data, expires, typeof look === 'string' && LOOK.test(look) ? look : '', typeof del === 'string' && SECRET.test(del) ? await hash(del) : '')
    .run()
  return saved.meta.changes ? json({ id }, 201) : json({ error: 'taken' }, 409)
}

/** Chỉ máy đã tạo thiệp mới có mã xoá */
async function deleteCard(req: Request, env: Env, id: string) {
  if (!(await allowed(req, env, 'xoa:'))) return json({ error: 'busy' }, 429)
  const del = req.headers.get('X-Delete-Code') ?? ''
  if (!ID.test(id) || !SECRET.test(del)) return json({ error: 'bad' }, 400)
  const [gone] = await env.DB.batch([
    env.DB.prepare('DELETE FROM cards WHERE id = ? AND del = ?').bind(id, await hash(del)),
    env.DB.prepare('DELETE FROM reports WHERE card NOT IN (SELECT id FROM cards) AND card = ?').bind(id),
  ])
  if (gone.meta.changes) return json({ ok: true })
  return (await findCard(env, id)) ? json({ error: 'not-yours' }, 403) : json({ error: 'not-found' }, 404)
}

async function saveReport(req: Request, env: Env) {
  if (!(await allowed(req, env, 'bao:'))) return json({ error: 'busy' }, 429)
  if (Number(req.headers.get('Content-Length') ?? 0) > 500) return json({ error: 'too-big' }, 413)
  const { id, key, reason } = ((await req.json().catch(() => null)) ?? {}) as { id?: unknown; key?: unknown; reason?: unknown }
  if (typeof id !== 'string' || !ID.test(id) || typeof key !== 'string' || !(SECRET.test(key) || CODE.test(key)) || !REASONS.includes(reason as string)) return json({ error: 'bad' }, 400)
  if (!(await findCard(env, id))) return json({ error: 'not-found' }, 404)
  // Một thiệp bị báo nhiều lần cũng chỉ cần giữ vài dòng
  await env.DB.prepare('INSERT INTO reports (card, key, reason, at) SELECT ?1, ?2, ?3, ?4 WHERE (SELECT COUNT(*) FROM reports WHERE card = ?1) < ?5')
    .bind(id, key, reason, Date.now(), MAX_REPORTS)
    .run()
  return json({ ok: true }, 201)
}

const findCard = (env: Env, id: string) =>
  ID.test(id)
    ? env.DB.prepare('SELECT name, data, look FROM cards WHERE id = ? AND expires > ?')
        .bind(id, Date.now())
        .first<{ name: string; data: string; look: string }>()
    : null

/** Trang người nhận: cùng một web, chỉ thay chữ trong ảnh xem trước của link */
async function cardPage(req: Request, env: Env, id: string) {
  const url = new URL(req.url)
  const page = await env.ASSETS.fetch(new Request(new URL('/', url)))
  const card = await Promise.resolve(findCard(env, id)).catch(() => null)
  const title = bagTitle(card?.name ?? '')
  const image = `${url.origin}/${card?.look ? `og/${card.look}` : 'og'}.jpg`
  const set = (content: string) => ({ element: (el: Element) => void el.setAttribute('content', content) })
  const res = new HTMLRewriter()
    .on('meta[property="og:title"]', set(title))
    .on('meta[property="og:url"]', set(url.origin + url.pathname))
    .on('meta[property="og:description"]', set('Chạm để bóc bao'))
    .on('meta[property="og:image"]', set(image))
    .on('meta[property="og:image:secure_url"]', set(image))
    .on('meta[name="description"]', set('Chạm để bóc bao'))
    .transform(page)
  const headers = new Headers(res.headers)
  headers.set('X-Robots-Tag', 'noindex')
  headers.set('Cache-Control', 'no-cache')
  headers.delete('ETag')
  return new Response(res.body, { status: 200, headers })
}

export default {
  async fetch(req, env) {
    const { pathname } = new URL(req.url)
    if (pathname === '/api/cards' && req.method === 'POST') return saveCard(req, env)
    const api = pathname.match(/^\/api\/cards\/([^/]+)$/)
    if (api && req.method === 'GET') {
      const card = await findCard(env, api[1])
      return card ? json({ name: card.name, data: card.data }) : json({ error: 'not-found' }, 404)
    }
    if (api && req.method === 'DELETE') return deleteCard(req, env, api[1])
    if (pathname === '/api/reports' && req.method === 'POST') return saveReport(req, env)
    if (pathname.startsWith('/api/')) return json({ error: 'not-found' }, 404)
    const page = pathname.match(/^\/t\/([^/]+)\/?$/)
    if (page) return cardPage(req, env, page[1])
    if (CODE.test(pathname.slice(1))) return cardPage(req, env, unlock(pathname.slice(1)).id)
    return env.ASSETS.fetch(req)
  },

  async scheduled(_event, env) {
    await env.DB.batch([
      env.DB.prepare('DELETE FROM cards WHERE expires <= ?').bind(Date.now()),
      env.DB.prepare('DELETE FROM reports WHERE card NOT IN (SELECT id FROM cards)'),
    ])
  },
} satisfies ExportedHandler<Env>
