// Vẽ lại ảnh xem trước của link (public/og) từ src/card/scenes.ts,
// và các lớp khung, nền của từng mẫu (public/lop) từ src/card/TemplateArt.tsx, backgrounds.css để ghép khi lưu ảnh.
// Chạy: npm run anh-link, hoặc npm run anh-link -- og lop/T5-tren. Cần máy có Chrome.
import { mkdirSync, writeFileSync } from 'node:fs'
import { chromium } from 'playwright-core'
import { createServer } from 'vite'

const all = [
  ...Array.from({ length: 18 }, (_, i) => `og/T${i}`),
  ...['cloud', 'moon', 'rays', 'gingham', 'mint', 'peach'].map((n) => `lop/bg-${n}`),
  ...['T10', 'T11', 'T12', 'T14'].map((id) => `lop/${id}-duoi`),
  // Mẫu nào phần trên chỉ có chữ thì không cần
  ...['T1', 'T2', 'T3', 'T5', 'T10', 'T11', 'T12', 'T13', 'T15'].map((id) => `lop/${id}-tren`),
]
const wanted = process.argv.slice(2)
const jobs = wanted.length ? all.filter((j) => wanted.some((w) => j === w || j.startsWith(`${w}/`))) : all

mkdirSync('public/lop', { recursive: true })
const server = await createServer({ server: { port: 5190, strictPort: true, host: '127.0.0.1' }, logLevel: 'error' })
await server.listen()
const browser = await chromium.launch({ channel: 'chrome' })
const work = async () => {
  for (let job; (job = jobs.shift()); ) {
    const og = job.startsWith('og/')
    const page = await browser.newPage({ viewport: og ? { width: 1200, height: 630 } : { width: 390, height: 520 }, deviceScaleFactor: og ? 1 : 2.5 })
    await page.goto(`http://127.0.0.1:5190/ve-anh/${job}`)
    await page.waitForSelector(og ? '.bag-env' : '.shot', { state: 'attached' })
    await page.waitForLoadState('networkidle')
    await page.evaluate(() => document.fonts.ready)
    // Đứng yên ở tư thế gốc cho ảnh ngay ngắn
    if (og) await page.waitForTimeout(1200)
    await page.addStyleTag({ content: '*{animation:none!important}' })
    if (og) await page.locator('.shot').screenshot({ path: `public/${job}.jpg`, type: 'jpeg', quality: 82 })
    else {
      const png = await page.screenshot({ omitBackground: true })
      const webp = await page.evaluate(async (b64) => {
        const img = new Image()
        img.src = `data:image/png;base64,${b64}`
        await img.decode()
        const c = document.createElement('canvas')
        c.width = img.naturalWidth
        c.height = img.naturalHeight
        c.getContext('2d').drawImage(img, 0, 0)
        return c.toDataURL('image/webp', 0.9).split(',')[1]
      }, png.toString('base64'))
      writeFileSync(`public/${job}.webp`, Buffer.from(webp, 'base64'))
    }
    await page.close()
  }
}
await Promise.all([work(), work(), work()])
await browser.close()
await server.close()
