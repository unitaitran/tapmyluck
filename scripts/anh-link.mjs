// Vẽ lại ảnh xem trước của link (public/og) và nền ảnh story (public/story) từ src/card/scenes.ts.
// Chạy: npm run anh-link, hoặc npm run anh-link -- T1 T5. Cần máy có Chrome.
import { chromium } from 'playwright-core'
import { createServer } from 'vite'

const server = await createServer({ server: { port: 5190, strictPort: true, host: '127.0.0.1' }, logLevel: 'error' })
await server.listen()
const browser = await chromium.launch({ channel: 'chrome' })
const wanted = process.argv.slice(2).filter((a) => /^T\d+$/.test(a))
const jobs = (wanted.length ? wanted : Array.from({ length: 18 }, (_, i) => `T${i}`)).flatMap((id) => [['og', id], ['story', id]])
const work = async () => {
  for (let job; (job = jobs.shift()); ) {
    const [kind, id] = job
    const og = kind === 'og'
    const page = await browser.newPage({ viewport: og ? { width: 1200, height: 630 } : { width: 390, height: 694 }, deviceScaleFactor: og ? 1 : 1080 / 390 })
    await page.goto(`http://127.0.0.1:5190/ve-anh/${kind}/${id}`)
    await page.waitForSelector('.bag-env')
    await page.waitForLoadState('networkidle')
    await page.evaluate(() => document.fonts.ready)
    await page.waitForTimeout(1200)
    // Đứng yên ở tư thế gốc cho ảnh ngay ngắn
    await page.addStyleTag({ content: '*{animation:none!important}' })
    await page.locator('.shot').screenshot({ path: `public/${kind}/${id}.jpg`, type: 'jpeg', quality: og ? 82 : 86 })
    await page.close()
  }
}
await Promise.all([work(), work(), work()])
await browser.close()
await server.close()
