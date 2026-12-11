import react from '@vitejs/plugin-react'
import { cwd } from 'node:process'
import { fileURLToPath } from 'node:url'
import { defineConfig, loadEnv, searchForWorkspaceRoot } from 'vite'
import tailwindcss from '@tailwindcss/vite'
import { DEFAULT_API_BASE_URL } from './src/constants/api.js'

export default defineConfig(({ mode, command }) => {
  const env = loadEnv(mode, fileURLToPath(new URL('.', import.meta.url)), '')
  const apiTarget = env.API_PROXY_TARGET || 'http://localhost:5000'
  if (command === 'build') {
    const apiUrl = env.VITE_API_URL || DEFAULT_API_BASE_URL
    let valid = apiUrl.startsWith('/') && !apiUrl.startsWith('//') && !/[\\?#\s]/.test(apiUrl)
    if (!valid) {
      try {
        const url = new URL(apiUrl)
        const host = url.hostname.toLowerCase().replace(/\.$/, '')
        const local = host === 'localhost' || host.endsWith('.localhost') || host === '0.0.0.0' || host.startsWith('127.') || host === '[::1]' || host === '[::]'
        valid = ['http:', 'https:'].includes(url.protocol) && !local && !url.username && !url.password && !url.search && !url.hash && apiUrl === apiUrl.trim() && !apiUrl.includes('\\')
      } catch {
        valid = false
      }
    }
    if (!valid) throw new Error('VITE_API_URL phải là đường dẫn cùng origin (ví dụ /api/v1) hoặc URL HTTP(S) triển khai; không dùng localhost/loopback khi build.')
  }


  return {
  plugins: [react(), tailwindcss()],
  server: {
    proxy: {
      '/api': {
        target: apiTarget,
        changeOrigin: true,
      },
    },
    fs: {
      allow: [
        searchForWorkspaceRoot(cwd()),
        fileURLToPath(new URL('../shared', import.meta.url)),
      ],
    },
  },
  }
})
