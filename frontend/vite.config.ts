import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { handleInquiry } from './server/inquiries.mjs';
import { applySeo } from './server/seo.mjs';
export default defineConfig({
  server: {
    proxy: {
      '/api': {
        target: 'http://localhost:5080',
        changeOrigin: true,
      },
      '/hubs': {
        target: 'http://localhost:5080',
        ws: true,
      },
    },
  },
  plugins: [react(), {
    name: 'athera-site',
    configureServer(server) { server.middlewares.use(handleInquiry); },
    configurePreviewServer(server) { server.middlewares.use(handleInquiry); },
    transformIndexHtml: { order: 'post', handler(html, ctx) {
      return ctx.server ? applySeo(html, ctx.originalUrl || ctx.path) : html;
    } },
  }],
});
