import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const isCA = process.env.BUILD_TARGET === 'ca';

  return {
    base: isCA ? '/ca/' : '/',
    plugins: [react()],
    define: {
      '__BUILD_TARGET__': JSON.stringify(process.env.BUILD_TARGET || '')
    },
    optimizeDeps: {
      include: ['react-quill-new']
    }
  };
})
