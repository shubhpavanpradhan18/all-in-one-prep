import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [react()],
  server: {
    // In development, any request to /api is forwarded to the Express
    // server, so the browser sees one origin and no CORS setup is needed.
    proxy: {
      '/api': 'http://localhost:5000',
    },
  },
})
