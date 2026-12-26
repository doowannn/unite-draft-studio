import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

function localPlayerApiPlugin(): Plugin {
  return {
    name: 'local-player-api',
    configureServer(server) {
      server.middlewares.use('/api/player', async (req, res) => {
        try {
          const mod = (await server.ssrLoadModule('/api/player.ts')) as {
            GET: (request: Request) => Promise<Response>;
          };
          const reqUrl = new URL(req.url || '/', 'http://localhost:5173');
          reqUrl.pathname = '/api/player';
          const webRes = await mod.GET(new Request(reqUrl.toString(), { method: 'GET' }));
          res.statusCode = webRes.status;
          webRes.headers.forEach((value, key) => res.setHeader(key, value));
          res.end(await webRes.text());
        } catch {
          res.statusCode = 500;
          res.setHeader('Content-Type', 'application/json');
          res.end(
            JSON.stringify({
              ok: false,
              reason: 'offline',
              message: 'Endpoint lokal /api/player gagal dijalankan.',
            })
          );
        }
      });
    },
  };
}

export default defineConfig({
  plugins: [react(), tailwindcss(), localPlayerApiPlugin()],
});
