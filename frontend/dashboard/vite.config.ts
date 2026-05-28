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
});

