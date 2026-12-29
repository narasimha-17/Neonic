import { resolve } from 'node:path';
import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

/*
 * `vite` doesn't run the api/ folder, so in development this answers /api/chat with the same handler Vercel runs,
 * using the keys in .env.local. It only exists in the dev server: the built site is untouched.
 */
function localApi() {
  return {
    name: 'local-api',
    configureServer(server) {
      for (const [key, value] of Object.entries(loadEnv(server.config.mode, server.config.root, ''))) {
        if (process.env[key] === undefined) process.env[key] = value;
      }
      for (const route of ['chat', 'api-request']) server.middlewares.use(`/api/${route}`, async (req, res) => {
        const chunks = [];
        for await (const chunk of req) chunks.push(chunk);
        try { req.body = JSON.parse(Buffer.concat(chunks).toString() || '{}'); } catch { req.body = {}; }
        const reply = {
          status(code) { res.statusCode = code; return reply; },
          json(body) { res.setHeader('Content-Type', 'application/json'); res.end(JSON.stringify(body)); return reply; }
        };
        try {
          const { default: handler } = await server.ssrLoadModule(`/api/${route}.js`);
          await handler(req, reply);
        } catch (error) {
          console.error(`api/${route} failed:`, error.message);
          reply.status(500).json({ success: false, error: 'The local API failed' });
        }
      });
    }
  };
}

export default defineConfig({
  plugins: [react(), localApi()],
  /* Relative paths so the build works from any folder on a static host. */
  base: './',
  build: {
    rollupOptions: {
      input: {
        main: resolve(import.meta.dirname, 'index.html'),
        login: resolve(import.meta.dirname, 'login.html'),
        app: resolve(import.meta.dirname, 'app.html'),
        bi: resolve(import.meta.dirname, 'bi.html'),
        dev: resolve(import.meta.dirname, 'dev.html'),
        about: resolve(import.meta.dirname, 'about.html'),
        api: resolve(import.meta.dirname, 'api.html'),
        usecases: resolve(import.meta.dirname, 'usecases.html'),
        products: resolve(import.meta.dirname, 'products.html'),
        privacy: resolve(import.meta.dirname, 'privacy.html'),
        terms: resolve(import.meta.dirname, 'terms.html')
      }
    }
  }
});
