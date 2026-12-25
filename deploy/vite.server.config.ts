import { defineConfig } from 'vite'

export default defineConfig({
  publicDir: false,
  // Bản chạy trên VPS không có node_modules nên gói luôn thư viện vào
  ssr: { noExternal: true },
  build: { ssr: 'deploy/server.ts', outDir: 'dist-server', target: 'node24', rollupOptions: { output: { entryFileNames: 'server.mjs', chunkFileNames: '[name].mjs' } } },
})
