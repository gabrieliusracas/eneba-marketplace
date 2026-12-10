import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

const apiProxyTarget = process.env.API_PROXY_TARGET

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    proxy: apiProxyTarget
      ? {
          '^(?:/api|/sanctum|/logout|/up)(?:/|\\?|$)': {
            target: apiProxyTarget,
            changeOrigin: false,
          },
          '^/(?:login|register)/?(?:\\?|$)': {
            target: apiProxyTarget,
            changeOrigin: false,
            bypass: (request) =>
              request.method === 'GET' || request.method === 'HEAD' ? request.url : undefined,
          },
        }
      : undefined,
  },
})
