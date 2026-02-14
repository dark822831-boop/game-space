import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  server: {
    host: true,
    allowedHosts: [
      '.loca.lt',
      '.ngrok-free.app',
      '.ngrok-free.dev',
      '.ngrok.io',
    ], // разрешаем поддомены ngrok и loca.lt
  },
  build: {
    chunkSizeWarningLimit: 2000,
  },
  plugins: [
    react(),
    {
      name: 'client-console-forwarder',
      configureServer(server) {
        server.middlewares.use('/__client-log', (req, res) => {
          if (req.method !== 'POST') {
            res.statusCode = 405;
            res.end('Method Not Allowed');
            return;
          }

          let raw = '';
          req.on('data', (chunk) => {
            raw += chunk;
            if (raw.length > 1_000_000) req.destroy();
          });

          req.on('end', () => {
            try {
              const payload = raw ? JSON.parse(raw) : {};
              const level = payload.level || 'log';
              const message = payload.message || '';
              const stack = payload.stack || '';
              const url = payload.url || '';

              const prefix = `[browser:${level}]`;
              console.log(prefix, message, url);
              if (stack) {
                console.log(stack);
              }
            } catch (e) {
              console.log('[browser:log] (failed to parse payload)', raw);
            }

            res.statusCode = 204;
            res.end();
          });
        });
      },
    },
  ],
})