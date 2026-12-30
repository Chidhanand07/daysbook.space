import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'

export default defineConfig(({ mode }) => {
  const env = { ...loadEnv(mode, process.cwd(), 'AMPLIFY_BACKEND_'), ...process.env }
  return {
    plugins: [react()],
    // Named one by one, so a secret with a similar name can never end up in the browser
    define: {
      'import.meta.env.AMPLIFY_BACKEND_URL': JSON.stringify(env.AMPLIFY_BACKEND_URL ?? ''),
      'import.meta.env.AMPLIFY_BACKEND_PUBLISHABLE_KEY': JSON.stringify(env.AMPLIFY_BACKEND_PUBLISHABLE_KEY ?? ''),
    },
    build: { target: 'es2022', chunkSizeWarningLimit: 700 },
  }
})
