import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/productos': 'http://localhost:3000',
      '/pedidos': 'http://localhost:3000',
      '/sesion': 'http://localhost:3000',
      '/registro': 'http://localhost:3000',
    },
  },
});
