import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// Phần lưu thiệp, chạy bằng `npm start`
const SERVER = 'http://127.0.0.1:5180'

export default defineConfig({
  plugins: [react()],
  // Trình duyệt trong Mess, Zalo trên máy cũ thường chậm cập nhật
  server: { port: 5181, proxy: { '/api': SERVER } },
  // `npm run phone`: mở bản dựng cho điện thoại cùng Wi-Fi, vì tường lửa Windows chặn thẳng cổng của wrangler
  preview: { port: 5181, strictPort: true, host: true, proxy: { '/api': SERVER, '/t/': SERVER, '^/[A-Za-z0-9]{8}$': SERVER } },
  build: { target: ['es2020', 'safari14', 'chrome87'] },
})
