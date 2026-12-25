import { defineConfig } from 'vite'

export default defineConfig({
  publicDir: false,
  build: { ssr: 'deploy/server.ts', outDir: 'dist-server', target: 'node24', rollupOptions: { output: { entryFileNames: 'server.mjs', chunkFileNames: '[name].mjs' } } },
})
