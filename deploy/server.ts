// Chạy worker/index.ts trên VPS bằng Node thay cho Cloudflare. Không sửa gì trong worker.
import { createServer } from 'node:http'
import { mkdirSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { extname, join, resolve, sep } from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { Readable } from 'node:stream'

const ROOT = resolve(process.env.DIST ?? 'dist')
const DATA = resolve(process.env.DATA ?? 'data')
const PORT = Number(process.env.PORT ?? 8080)
const MAX_BODY = 100_000

// ---- Kho thiệp (thay D1)
mkdirSync(DATA, { recursive: true })
const db = new DatabaseSync(join(DATA, 'cards.sqlite'))
db.exec('PRAGMA journal_mode = WAL; PRAGMA busy_timeout = 5000; CREATE TABLE IF NOT EXISTS migrations (name TEXT PRIMARY KEY)')
for (const f of readdirSync('migrations').filter((f) => f.endsWith('.sql')).sort()) {
  if (db.prepare('SELECT 1 FROM migrations WHERE name = ?').get(f)) continue
  db.exec('BEGIN')
  try {
    db.exec(readFileSync(join('migrations', f), 'utf8'))
    db.prepare('INSERT INTO migrations VALUES (?)').run(f)
    db.exec('COMMIT')
  } catch (e) {
    db.exec('ROLLBACK')
    throw e
  }
}

type Value = string | number | null
const statement = (sql: string, values: Value[] = []) => {
  // Kiểu ?1, ?2 phải truyền theo tên
  const args = () => (/\?\d/.test(sql) ? [Object.fromEntries(values.map((v, i) => [`?${i + 1}`, v]))] : values) as Value[]
  const runNow = () => ({ success: true, results: [], meta: { changes: Number(db.prepare(sql).run(...args()).changes) } })
  return {
    bind: (...v: Value[]) => statement(sql, v),
    run: async () => runNow(),
    first: async () => db.prepare(sql).get(...args()) ?? null,
    runNow,
  }
}
const DB = {
  prepare: (sql: string) => statement(sql),
  batch: async (list: { runNow: () => unknown }[]) => {
    db.exec('BEGIN')
    try {
      const out = list.map((s) => s.runNow())
      db.exec('COMMIT')
      return out
    } catch (e) {
      db.exec('ROLLBACK')
      throw e
    }
  },
}

// ---- Giới hạn số lần gọi: 60 lần mỗi phút như trong wrangler.jsonc
const hits = new Map<string, number>()
setInterval(() => hits.clear(), 60_000).unref()
const SAVE_LIMIT = {
  limit: async ({ key }: { key: string }) => {
    const n = (hits.get(key) ?? 0) + 1
    hits.set(key, n)
    return { success: n <= 60 }
  },
}

// ---- File của web
const TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.webp': 'image/webp', '.jpg': 'image/jpeg', '.png': 'image/png', '.gif': 'image/gif', '.svg': 'image/svg+xml', '.ico': 'image/x-icon',
  '.woff': 'font/woff', '.woff2': 'font/woff2', '.json': 'application/json', '.txt': 'text/plain; charset=utf-8',
}
const ASSETS = {
  fetch: async (req: Request) => {
    let path = '/'
    try { path = decodeURIComponent(new URL(req.url).pathname) } catch { /* đường dẫn hỏng thì mở trang đầu */ }
    let file = resolve(ROOT, '.' + path)
    let found = false
    try { found = !path.includes('\0') && file.startsWith(ROOT + sep) && statSync(file).isFile() } catch { /* không có file */ }
    // File thiếu thì báo 404, còn đường dẫn trang thì mở web
    if (!found && /^\/(assets|img|og|story|gif)\//.test(path)) return new Response('Not found', { status: 404 })
    if (!found) file = join(ROOT, 'index.html')
    const cache = path.startsWith('/assets/') && found ? 'public, max-age=31536000, immutable' : file.endsWith('.html') ? 'no-cache' : /^\/(img|gif)\//.test(path) ? 'public, max-age=86400' : 'public, max-age=3600'
    const body = readFileSync(file)
    return new Response(body, {
      // Có trang đọc link cần biết trước dung lượng mới chịu lấy ảnh
      headers: { ...(!file.endsWith('.html') && { 'Content-Length': String(body.length) }), 'Content-Type': TYPES[extname(file).toLowerCase()] ?? 'application/octet-stream', 'Cache-Control': cache, 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'strict-origin-when-cross-origin' },
    })
  },
}

// ---- HTMLRewriter, chỉ đủ cho hai kiểu worker đang dùng: "title" và meta[thuộc-tính="giá trị"]
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
type Handler = { element: (el: { setInnerContent: (s: string) => void; setAttribute: (k: string, v: string) => void }) => void }
class Rewriter {
  rules: [string, Handler][] = []
  on(selector: string, handler: Handler) {
    this.rules.push([selector, handler])
    return this
  }
  transform(res: Response) {
    const rules = this.rules
    const body = new ReadableStream({
      async start(c) {
        let html = await res.text()
        for (const [selector, handler] of rules) {
          const meta = /^meta\[([\w-]+)="([^"]+)"\]$/.exec(selector)
          if (!meta && selector !== 'title') throw new Error(`Chưa hỗ trợ ${selector}`)
          const find = meta ? new RegExp(`<meta\\b[^>]*\\b${meta[1]}="${meta[2]}"[^>]*>`, 'g') : /<title>[^<]*<\/title>/g
          html = html.replace(find, (tag) => {
            handler.element({
              setInnerContent: (s) => { tag = `<title>${esc(s)}</title>` },
              setAttribute: (k, v) => { tag = tag.replace(new RegExp(`\\b${k}="[^"]*"`), () => `${k}="${esc(v)}"`) },
            })
            return tag
          })
        }
        c.enqueue(new TextEncoder().encode(html))
        c.close()
      },
    })
    return new Response(body, { status: res.status, headers: res.headers })
  }
}
;(globalThis as unknown as { HTMLRewriter: unknown }).HTMLRewriter = Rewriter

const env = { DB, SAVE_LIMIT, ASSETS }
type Worker = { fetch: (req: Request, env: unknown) => Promise<Response>; scheduled: (e: unknown, env: unknown) => Promise<void> }

async function serve() {
  const worker = (await import('../worker/index')).default as unknown as Worker

  const server = createServer(async (req, res) => {
    try {
      const chunks: Buffer[] = []
      let size = 0
      for await (const chunk of req) {
        size += chunk.length
        if (size > MAX_BODY) {
          res.writeHead(413, { 'Content-Type': 'application/json', Connection: 'close' }).end('{"error":"too-big"}')
          return
        }
        chunks.push(chunk)
      }
      const headers = new Headers()
      for (const [k, v] of Object.entries(req.headers)) if (v !== undefined) headers.set(k, String(v))
      // Caddy đứng trước và tự ghi địa chỉ thật, khách không giả được
      headers.set('CF-Connecting-IP', String(req.headers['x-forwarded-for'] ?? req.socket.remoteAddress).split(',').pop()!.trim())
      const url = new URL(`${req.headers['x-forwarded-proto'] === 'https' ? 'https' : 'http'}://${req.headers.host ?? 'localhost'}`)
      const [path, query] = (req.url ?? '/').split('?')
      url.pathname = path
      url.search = query ?? ''
      const body = req.method === 'GET' || req.method === 'HEAD' ? undefined : Buffer.concat(chunks)
      const out = await worker.fetch(new Request(url, { method: req.method, headers, body }), env)
      res.writeHead(out.status, Object.fromEntries(out.headers))
      if (req.method === 'HEAD' || !out.body) res.end()
      else Readable.fromWeb(out.body as never).on('error', () => res.destroy()).pipe(res)
    } catch (e) {
      console.error(e)
      if (!res.headersSent) res.writeHead(500, { 'Content-Type': 'application/json' })
      res.end('{"error":"server"}')
    }
  })

  // Xoá thiệp hết hạn: lúc khởi động và mỗi 6 tiếng
  const clean = () => worker.scheduled(null, env).catch(console.error)
  void clean()
  setInterval(clean, 6 * 3_600_000).unref()
  server.listen(PORT, () => console.log(`Đang chạy ở cổng ${PORT}`))
  for (const s of ['SIGTERM', 'SIGINT']) process.on(s, () => { server.close(() => process.exit(0)); setTimeout(() => process.exit(0), 3000).unref() })
}

/** node server.js bao-xau [xoa|bo <mã>] */
function reports([action, id]: string[]) {
  const site = `https://${process.env.SITE_DOMAIN ?? 'localhost'}`
  if (!action) {
    const why: Record<string, string> = { anh: 'dùng ảnh người khác', lua: 'lừa đảo, giả mạo', xau: 'lời lẽ xấu' }
    const rows = db.prepare('SELECT r.card, r.key, r.reason, r.at, c.name FROM reports r JOIN cards c ON c.id = r.card ORDER BY r.at DESC LIMIT 100').all() as Record<string, string>[]
    for (const r of rows) console.log(`${new Date(Number(r.at)).toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' })} | ${why[r.reason]} | ${r.name || 'không tên'} | ${site}/${r.key.length === 8 ? r.key : `t/${r.card}#${r.key}`} | mã ${r.card}`)
    if (!rows.length) console.log('Không có thiệp nào bị báo xấu.')
  } else if ((action === 'xoa' || action === 'bo') && /^[A-Za-z0-9]{10}$/.test(id ?? '')) {
    if (action === 'xoa') db.prepare('DELETE FROM cards WHERE id = ?').run(id)
    db.prepare('DELETE FROM reports WHERE card = ?').run(id)
    console.log(action === 'xoa' ? `Đã xoá thiệp ${id}.` : `Đã bỏ báo xấu của thiệp ${id}.`)
  } else {
    console.error('Dùng: bao-xau, bao-xau xoa <mã>, hoặc bao-xau bo <mã>')
    process.exit(1)
  }
}

if (process.argv[2] === 'bao-xau') reports(process.argv.slice(3))
else void serve()
