import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { VitePWA } from 'vite-plugin-pwa'
import { defineConfig } from 'vite'

// base: '/krumpet-call/' так GitHub Pages отдаёт ассеты из подпапки репозитория
export default defineConfig({
  base: '/krumpet-call/',
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icon.svg', 'apple-180.png'],
      manifest: {
        id: './',
        name: 'Крумпет Call',
        short_name: 'Крумпет',
        description: 'Видеосвязь, чат, игры и ИИ-бот для семьи',
        lang: 'ru',
        start_url: './',
        scope: './',
        display: 'standalone',
        background_color: '#0b0c0e',
        theme_color: '#0b0c0e',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,woff2,png,svg}'],
        // Проверка связи ходит в сеть с cache: 'no-store' — её пропускаем мимо service worker'а
        navigateFallbackDenylist: [/^\/api\//],
      },
    }),
  ],
})
