import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import type { ProxyOptions } from 'vite'
import { fileURLToPath, URL } from 'node:url'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), 'VITE_')
  const target = env.VITE_PROXY_TARGET || 'http://localhost:8080'

  const proxy: Record<string, ProxyOptions> = {
    '/api/v1': {
      target,
      changeOrigin: true,
      secure: false,
      configure: (proxy) => {
        proxy.on('proxyReq', (proxyReq) => {
          proxyReq.removeHeader('origin')
          proxyReq.removeHeader('referer')
        })
      },
    },
  }

  return {
    plugins: [react()],
    resolve: {
      alias: {
        '@': fileURLToPath(new URL('./src', import.meta.url)),
      },
    },
    server: {
      host: true,
      port: 5173,
      strictPort: true,
      allowedHosts: ['hnamofficial.id.vn', 'localhost', '127.0.0.1'],
      proxy,
    },
    preview: {
      host: true,
      port: 5173,
      strictPort: true,
      allowedHosts: ['hnamofficial.id.vn', 'localhost', '127.0.0.1'],
      proxy,
    },
  }
})