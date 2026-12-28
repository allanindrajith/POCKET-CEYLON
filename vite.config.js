import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
export default defineConfig(({ mode }) => ({
  plugins: [react()],
  build: {
    chunkSizeWarningLimit: 880,
    ...(mode === 'offline'
      ? {
          modulePreload: false,
          copyPublicDir: false,
          cssCodeSplit: false,
          outDir: 'dist-offline',
          rollupOptions: { output: { inlineDynamicImports: true } },
        }
      : {}),
  },
}))
