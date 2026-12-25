import { createHash } from 'node:crypto'
import { readdirSync, readFileSync } from 'node:fs'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// Phần lưu thiệp, chạy bằng `npm start`
const SERVER = 'http://127.0.0.1:5180'

// Ảnh vẽ sẵn mà đổi thì địa chỉ cũng đổi, máy khách không ghép nền cũ với bố cục mới
const art = createHash('sha256')
for (const dir of ['story', 'gif', 'og']) for (const f of readdirSync(`public/${dir}`).sort()) art.update(readFileSync(`public/${dir}/${f}`))

export default defineConfig({
  define: { __ART__: JSON.stringify(art.digest('hex').slice(0, 8)) },
  plugins: [react()],
  // Trình duyệt trong Mess, Zalo trên máy cũ thường chậm cập nhật
  server: { port: 5181, proxy: { '/api': SERVER } },
  // `npm run phone`: mở bản dựng cho điện thoại cùng Wi-Fi, vì tường lửa Windows chặn thẳng cổng của wrangler
  preview: { port: 5181, strictPort: true, host: true, proxy: { '/api': SERVER, '/t/': SERVER, '^/[A-Za-z0-9]{8}$': SERVER } },
  build: { target: ['es2020', 'safari14', 'chrome87'] },
})
