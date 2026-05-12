import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      // so fetch('/v1/...') works without CORS drama in dev
      '/v1': {
        // backend dev script binds 3040 so random junk on 3000 doesn't break you
        target: 'http://127.0.0.1:3040',
        changeOrigin: true,
      },
    },
  },
});
