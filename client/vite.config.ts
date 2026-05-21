import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'

const __dirname = path.dirname(fileURLToPath(import.meta.url))

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  // server/index.js 기본 PORT(5000)와 맞춤. 다르면 client/.env에 설정
  const apiOrigin =
    (env.VITE_DEV_API_ORIGIN ?? 'http://127.0.0.1:5000').replace(/\/$/, '')

  return {
    plugins: [react()],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, 'src'),
      },
    },
    server: {
      port: 5173,
      proxy: {
        // /api/users 는 Express가 /api/users 로 받도록 그대로 전달
        '/api/users': {
          target: apiOrigin,
          changeOrigin: true,
        },
        '/api/auth': {
          target: apiOrigin,
          changeOrigin: true,
        },
        '/api/products': {
          target: apiOrigin,
          changeOrigin: true,
        },
        '/api/cart': {
          target: apiOrigin,
          changeOrigin: true,
        },
        '/api/orders': {
          target: apiOrigin,
          changeOrigin: true,
        },
        '/api/admin': {
          target: apiOrigin,
          changeOrigin: true,
        },
        // /api/health 등 → 서버의 /health 로 (기존 동작 유지)
        '/api': {
          target: apiOrigin,
          changeOrigin: true,
          rewrite: (p) => p.replace(/^\/api/, ''),
        },
      },
    },
  }
})
