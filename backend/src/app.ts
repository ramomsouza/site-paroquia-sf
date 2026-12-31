import cors from '@fastify/cors';
import multipart from '@fastify/multipart';
import rateLimit from '@fastify/rate-limit';
import Fastify, { type FastifyError } from 'fastify';
import {
  jsonSchemaTransform,
  serializerCompiler,
  validatorCompiler,
  type ZodTypeProvider,
} from 'fastify-type-provider-zod';
import { z } from 'zod';

import { env, obterOrigensPermitidas } from './config/env.js';
import { authPlugin } from './plugins/auth.js';

import { authRoutes } from './routes/auth.routes.js';
import { articleRoutes } from './routes/articles.routes.js';
import { uploadRoutes } from './routes/upload.routes.js';
import { pingRoutes } from './routes/ping.routes.js';
import { horarioRoutes } from './routes/horarios.routes.js';
import { padreRoutes } from './routes/padres.routes.js';
import { igrejaRoutes } from './routes/igrejas.routes.js';
import { eventoRoutes } from './routes/eventos.routes.js';

export async function buildApp() {
  const app = Fastify({
    logger: process.env.NODE_ENV !== 'test',
    // Confia apenas no primeiro proxy reverso (Vercel), evitando spoofing via X-Forwarded-For
    trustProxy: (_address: string, hop: number) => hop === 1,
  }).withTypeProvider<ZodTypeProvider>();

  // Faz o Fastify entender schemas Zod para validar body/params/query
  // e serializar as respostas
  app.setValidatorCompiler(validatorCompiler);
  app.setSerializerCompiler(serializerCompiler);

  // Restringe CORS às origens definidas em FRONTEND_URL (lista separada por vírgula)
  const origensPermitidas = obterOrigensPermitidas(env.FRONTEND_URL);

  await app.register(cors, {
    origin: (origin, callback) => {
      // Permite requisições sem header Origin (curl, cron /ping, healthcheck, server-to-server)
      if (!origin) {
        callback(null, true);
        return;
      }
      const origemNormalizada = origin.replace(/\/+$/, '');
      callback(null, origensPermitidas.has(origemNormalizada));
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS', 'HEAD'],
    allowedHeaders: ['Content-Type', 'Authorization', 'Accept', 'Origin', 'X-Requested-With'],
  });

  // Rate limit opt-in por rota (ex.: POST /auth/login e PUT /auth/senha)
  await app.register(rateLimit, {
    global: false,
    errorResponseBuilder: (_request, context) => {
      const err = new Error(
        `Muitas tentativas. Aguarde ${context.after} e tente novamente.`
      ) as Error & { statusCode: number };
      err.statusCode = context.statusCode;
      return err;
    },
  });

  await app.register(multipart);

  await app.register(authPlugin);

  // Cabeçalhos básicos de segurança e proteção contra cache de rotas autenticadas
  app.addHook('onSend', async (request, reply, payload) => {
    reply.header('X-Content-Type-Options', 'nosniff');
    reply.header('Referrer-Policy', 'strict-origin-when-cross-origin');
    if (request.url.includes('/auth/') || request.url.includes('/admin/')) {
      reply.header('Cache-Control', 'no-store');
    }
    return payload;
  });

  // Erros de validação, Prisma, 4xx e 5xx saem sempre no formato padrão { erro: string },
  // evitando expor detalhes internos ou stack traces em produção.
  app.setErrorHandler((error: FastifyError, request, reply) => {
    if (error.validation) {
      const detalhes = error.validation
        .map((item) => {
          const campo = item.instancePath.replace(/^\//, '').replace(/\//g, '.');
          return campo ? `${campo}: ${item.message}` : item.message;
        })
        .join('; ');
      return reply.code(400).send({ erro: detalhes || 'Requisição inválida' });
    }

    const codigoPrisma =
      typeof (error as { code?: unknown }).code === 'string'
        ? (error as { code: string }).code
        : undefined;

    if (codigoPrisma === 'P2025') {
      return reply.code(404).send({ erro: 'Registro não encontrado' });
    }

    if (codigoPrisma === 'P2002') {
      return reply.code(409).send({ erro: 'Registro já existente' });
    }

    if (codigoPrisma === 'P2003') {
      return reply.code(400).send({ erro: 'Referência inválida ou registro relacionado não encontrado' });
    }

    if (codigoPrisma === 'P2000') {
      return reply.code(400).send({ erro: 'Um dos campos excede o tamanho máximo permitido' });
    }

    if (error.statusCode && error.statusCode >= 400 && error.statusCode < 500) {
      if (error.statusCode === 429) {
        return reply.code(429).send({
          erro: error.message || 'Muitas tentativas. Tente novamente em breve.',
        });
      }
      return reply.code(error.statusCode).send({
        erro: error.message || 'Requisição inválida',
      });
    }

    request.log.error(error);
    const ehProducao = process.env.NODE_ENV === 'production';
    return reply.code(500).send({
      erro: ehProducao ? 'Erro interno' : error.message || 'Erro interno',
    });
  });

  // Rota raiz para conferir se a API está online pelo navegador
  app.get('/', async () => ({
    nome: 'Paróquia Notícias API',
    status: 'ok',
    timestamp: new Date().toISOString(),
  }));

  // Rotas de verificação de saúde da API
  app.get(
    '/api/saude',
    {
      schema: {
        response: {
          200: z.object({ status: z.literal('ok') }),
        },
      },
    },
    async () => ({ status: 'ok' as const })
  );

  app.get('/saude', async () => ({ status: 'ok' as const }));

  // Rota /api para facilidade de teste
  app.get('/api', async () => ({
    nome: 'Paróquia Notícias API',
    status: 'ok',
    saude: '/api/saude',
  }));

  // Registra as rotas com prefixo /api (padrão)
  await app.register(authRoutes, { prefix: '/api/auth' });
  await app.register(articleRoutes, { prefix: '/api/artigos' });
  await app.register(uploadRoutes, { prefix: '/api/upload' });
  await app.register(pingRoutes, { prefix: '/api/ping' });
  await app.register(horarioRoutes, { prefix: '/api/horarios' });
  await app.register(padreRoutes, { prefix: '/api/padres' });
  await app.register(igrejaRoutes, { prefix: '/api/igrejas' });
  await app.register(eventoRoutes, { prefix: '/api/eventos' });

  // Também registra as rotas SEM prefixo /api para compatibilidade total
  // caso o frontend tenha configurado VITE_API_URL sem o "/api" no final
  await app.register(authRoutes, { prefix: '/auth' });
  await app.register(articleRoutes, { prefix: '/artigos' });
  await app.register(uploadRoutes, { prefix: '/upload' });
  await app.register(pingRoutes, { prefix: '/ping' });
  await app.register(horarioRoutes, { prefix: '/horarios' });
  await app.register(padreRoutes, { prefix: '/padres' });
  await app.register(igrejaRoutes, { prefix: '/igrejas' });
  await app.register(eventoRoutes, { prefix: '/eventos' });

  return app;
}

export { jsonSchemaTransform };
