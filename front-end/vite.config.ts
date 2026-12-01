import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, '.', ['VITE_GOOGLE_CLIENT_ID', 'Google_Client_Id'])
  const googleClientId = env.VITE_GOOGLE_CLIENT_ID?.trim() || env.Google_Client_Id?.trim() || ''

  return {
    plugins: [react()],
    define: {
      'import.meta.env.VITE_GOOGLE_CLIENT_ID': JSON.stringify(googleClientId),
    },
  }
})
