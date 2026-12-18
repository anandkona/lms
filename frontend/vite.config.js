import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  build: {
    rollupOptions: {
      output: {
        /* vendor libraries in their own files: cached between releases and downloaded in parallel */
        manualChunks: (id) => {
          if (!id.includes('node_modules')) return undefined;
          if (/recharts|d3-|victory/.test(id)) return 'charts';
          if (/@mui|@emotion/.test(id)) return 'mui';
          if (/framer-motion/.test(id)) return 'motion';
          if (/sweetalert2/.test(id)) return 'swal';
          if (/react-router|react-dom|\/react\/|scheduler/.test(id)) return 'react';
          return undefined;
        },
      },
    },
  },
  server: {
    port: 5173,
    host: true, // also listen on the network address, so other devices on the same Wi-Fi can open the app
    proxy: {
      '/api': {
        target: 'http://localhost:8000',
        changeOrigin: true,
      },
    },
  },
});
