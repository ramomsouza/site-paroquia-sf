import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';

// Middleware apenas para ambiente de desenvolvimento local (vite dev):
// permite ler o feed público .ics do Google Agenda sem erro de CORS mesmo quando
// VITE_API_URL aponta para uma API remota que ainda não recebeu o deploy novo.
function googleCalendarDevProxy(): Plugin {
  return {
    name: 'google-calendar-dev-proxy',
    configureServer(server) {
      server.middlewares.use('/__dev/google-calendar-ics', async (req, res) => {
        try {
          const reqUrl = new URL(req.url ?? '', 'http://localhost');
          const icsUrlParam = reqUrl.searchParams.get('icsUrl') ?? '';
          const parsed = new URL(icsUrlParam);

          if (
            parsed.protocol !== 'https:' ||
            parsed.hostname !== 'calendar.google.com' ||
            !parsed.pathname.startsWith('/calendar/ical/')
          ) {
            res.statusCode = 400;
            res.setHeader('Content-Type', 'application/json; charset=utf-8');
            res.end(JSON.stringify({ erro: 'URL iCal inválida.' }));
            return;
          }

          const upstream = await fetch(parsed.toString(), {
            headers: { Accept: 'text/calendar, text/plain, */*' },
          });

          const body = await upstream.text();
          if (!upstream.ok || !body.includes('BEGIN:VCALENDAR')) {
            res.statusCode = 400;
            res.setHeader('Content-Type', 'application/json; charset=utf-8');
            res.end(
              JSON.stringify({
                erro: 'Agenda não encontrada ou privada. Deixe a agenda pública nas configurações do Google Agenda ou importe o arquivo .ics.',
              })
            );
            return;
          }

          res.statusCode = 200;
          res.setHeader('Content-Type', 'text/calendar; charset=utf-8');
          res.end(body);
        } catch {
          res.statusCode = 400;
          res.setHeader('Content-Type', 'application/json; charset=utf-8');
          res.end(JSON.stringify({ erro: 'Falha ao buscar o Google Agenda.' }));
        }
      });
    },
  };
}

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react(), googleCalendarDevProxy()],
});
