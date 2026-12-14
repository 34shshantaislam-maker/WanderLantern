import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Vendor code changes rarely, so it gets its own long-cached chunk; route
// chunks come from React.lazy in App.jsx.
export default defineConfig({
  plugins: [react()],
  server: { port: 5173, fs: { allow: ['..'] } },
  preview: { port: 4173 },
  build: {
    chunkSizeWarningLimit: 600,
    rollupOptions: {
      output: {
        manualChunks: {
          vendor: ['react', 'react-dom', 'react-router-dom'],
        },
      },
    },
  },
});
