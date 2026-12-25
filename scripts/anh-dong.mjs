// Vẽ ảnh động gửi bạn bè (public/gif) từ src/screens/ShotGif.tsx.
// Chạy: npm run anh-dong, hoặc npm run anh-dong -- T8 T9. Cần máy có Chrome.
import { mkdirSync, writeFileSync } from 'node:fs'
import gifenc from 'gifenc'
import { chromium } from 'playwright-core'
import { PNG } from 'pngjs'
import { createServer } from 'vite'

const { GIFEncoder, quantize, applyPalette } = gifenc
const W = 390
const H = 520
const FRAMES = 36
const SECONDS = 3
const CLEAR = 255
// Hình bay nhỏ quá nên bộ chọn màu hay bỏ sót, thêm sẵn cho khỏi xỉn
const EXTRA = [[255, 215, 116], [255, 158, 203], [155, 232, 193], [255, 107, 94], [240, 86, 127], [243, 199, 102], [47, 158, 107], [255, 255, 255]]

const server = await createServer({ server: { port: 5190, strictPort: true, host: '127.0.0.1' }, logLevel: 'error' })
await server.listen()
const browser = await chromium.launch({ channel: 'chrome' })
mkdirSync('public/gif', { recursive: true })
const wanted = process.argv.slice(2).filter((a) => /^T\d+$/.test(a))
const jobs = wanted.length ? wanted : Array.from({ length: 18 }, (_, i) => `T${i}`)

/** Thu nửa cho mịn cạnh */
function half(png) {
  const { data, width } = PNG.sync.read(png)
  const out = new Uint8ClampedArray(W * H * 4)
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) for (let k = 0; k < 4; k++) {
    const i = (y * 2 * width + x * 2) * 4 + k
    out[(y * W + x) * 4 + k] = (data[i] + data[i + 4] + data[i + width * 4] + data[i + width * 4 + 4]) / 4
  }
  return out
}

// Chấm xen theo ô cố định: vùng màu chuyển không bị vệt, mà chỗ đứng yên vẫn y hệt giữa các khung nên tệp nhẹ
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5]
function dither(px) {
  const out = new Uint8ClampedArray(px)
  for (let i = 0; i < W * H; i++) {
    const d = (BAYER[(((i / W) | 0) % 4) * 4 + ((i % W) % 4)] / 15 - 0.5) * 9
    for (let k = 0; k < 3; k++) out[i * 4 + k] += d
  }
  return out
}

function encode(frames) {
  const sample = new Uint8ClampedArray(frames.length * Math.ceil((W * H) / 11) * 4)
  let n = 0
  frames.forEach((f, j) => {
    for (let i = j % 11; i < W * H; i += 11) { sample.set(f.subarray(i * 4, i * 4 + 4), n); n += 4 }
  })
  const colors = quantize(sample.subarray(0, n), CLEAR - EXTRA.length, { format: 'rgb565' }).concat(EXTRA)
  while (colors.length < 256) colors.push([0, 0, 0])
  const usable = colors.slice(0, CLEAR)
  const gif = GIFEncoder()
  let shown = null
  let before = null
  frames.forEach((f, j) => {
    const now = applyPalette(dither(f), usable, 'rgb565')
    const pixels = new Uint8Array(now)
    if (shown) for (let i = 0; i < pixels.length; i++) {
      // Chỗ gần như không đổi thì giữ màu cũ
      const same = now[i] === shown[i] || Math.abs(f[i * 4] - before[i * 4]) + Math.abs(f[i * 4 + 1] - before[i * 4 + 1]) + Math.abs(f[i * 4 + 2] - before[i * 4 + 2]) < 7
      if (same) pixels[i] = CLEAR
      else {
        shown[i] = now[i]
        before.set(f.subarray(i * 4, i * 4 + 3), i * 4)
      }
    }
    else { shown = new Uint8Array(now); before = new Uint8ClampedArray(f) }
    // GIF tính giờ theo 1/100 giây
    const at = (k) => Math.round((k * SECONDS * 100) / FRAMES)
    gif.writeFrame(pixels, W, H, { palette: j ? undefined : colors, transparent: j > 0, transparentIndex: CLEAR, delay: (at(j + 1) - at(j)) * 10, dispose: 1, repeat: 0 })
  })
  gif.finish()
  return gif.bytes()
}

const work = async () => {
  for (let id; (id = jobs.shift()); ) {
    const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 2 })
    await page.goto(`http://127.0.0.1:5190/ve-anh/gif/${id}`)
    await page.waitForSelector('.bag-env')
    await page.waitForLoadState('networkidle')
    await page.evaluate(() => document.fonts.ready)
    const frames = []
    for (let j = 0; j < FRAMES; j++) {
      await page.evaluate((t) => window.gifFrame(t), j / FRAMES)
      frames.push(half(await page.screenshot()))
    }
    await page.close()
    const bytes = encode(frames)
    writeFileSync(`public/gif/${id}.gif`, bytes)
    console.log(id, Math.round(bytes.length / 1024), 'KB')
  }
}
await Promise.all([work(), work(), work()])
await browser.close()
await server.close()
