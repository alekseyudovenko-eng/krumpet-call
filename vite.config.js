import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'

// base: '/krumpet-call/' так GitHub Pages отдаёт ассеты из подпапки репозитория
export default defineConfig({
  base: '/krumpet-call/',
  plugins: [react(), tailwindcss()],
})
