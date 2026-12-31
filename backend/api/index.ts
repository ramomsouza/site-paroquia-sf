import type { IncomingMessage, ServerResponse } from 'node:http';
import type { FastifyInstance } from 'fastify';
import { buildApp } from '../src/app.js';

let appPromise: Promise<FastifyInstance> | null = null;

async function getApp(): Promise<FastifyInstance> {
  if (!appPromise) {
    appPromise = (async () => {
      const app = await buildApp();
      await app.ready();
      return app;
    })().catch((err) => {
      appPromise = null;
      throw err;
    });
  }
  return appPromise;
}

export default async function handler(req: IncomingMessage, res: ServerResponse) {
  try {
    const app = await getApp();

    // Na Vercel, o rewrite "/(.*) -> /api" pode entregar req.url como "/api" ou "/api?..."
    // Preserva sempre a querystring original se x-matched-path trouxer o caminho real.
    if (req.url && (req.url === '/api' || req.url.startsWith('/api?'))) {
      const matchedPath = req.headers['x-matched-path'];
      if (
        typeof matchedPath === 'string' &&
        matchedPath.startsWith('/') &&
        matchedPath !== '/api'
      ) {
        const idxQuery = req.url.indexOf('?');
        const queryString = idxQuery >= 0 ? req.url.slice(idxQuery) : '';
        req.url = matchedPath.includes('?') ? matchedPath : `${matchedPath}${queryString}`;
      }
    }

    await new Promise<void>((resolve, reject) => {
      res.once('finish', resolve);
      res.once('close', resolve);
      res.once('error', reject);
      app.server.emit('request', req, res);
    });
  } catch (err) {
    console.error('❌ Erro na execução da função serverless na Vercel:', err);
    if (res.writableEnded) return;
    const ehProducao = process.env.NODE_ENV === 'production';
    res.statusCode = 500;
    res.setHeader('Content-Type', 'application/json');
    res.end(
      JSON.stringify(
        ehProducao
          ? { erro: 'Erro interno na inicialização da API na Vercel' }
          : {
              erro: 'Erro interno na inicialização da API na Vercel',
              mensagem: err instanceof Error ? err.message : 'Erro desconhecido',
              stack: err instanceof Error ? err.stack : undefined,
            }
      )
    );
  }
}
