import { resolve } from 'node:path';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

/** Load `VITE_*` from the monorepo root `.env` (single env file). */
const repoRoot = resolve(__dirname, '../..');

export default defineConfig({
  envDir: repoRoot,
  plugins: [react()],
  server: {
    port: 5173,
  },
  build: {
    chunkSizeWarningLimit: 900,
    rollupOptions: {
      output: {
        manualChunks(id) {
          const f = id.replace(/\\/g, '/');
          if (!f.includes('/node_modules/')) return undefined;
          // Avoid circular vendor↔react-vendor splits (blank production SPA).
          if (f.includes('framer-motion')) return 'motion';
          if (f.includes('/@tanstack/')) return 'query';
          if (f.includes('/lucide-react/')) return 'icons';
          return 'vendor';
        },
      },
    },
  },
});

