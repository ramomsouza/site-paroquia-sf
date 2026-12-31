import fastifyJwt from '@fastify/jwt';
import type { FastifyInstance } from 'fastify';
import fp from 'fastify-plugin';
import { env } from '../config/env.js';
import { prisma } from '../lib/prisma.js';

async function authPluginImpl(app: FastifyInstance) {
  await app.register(fastifyJwt, {
    secret: env.JWT_SECRET,
    sign: { algorithm: 'HS256' },
    verify: { algorithms: ['HS256'] },
  });

  // Uso: fastify.get('/rota', { onRequest: [app.authenticate] }, handler)
  app.decorate('authenticate', async (request, reply) => {
    try {
      await request.jwtVerify();
    } catch {
      return reply.code(401).send({ erro: 'Não autorizado' });
    }

    // Valida que o admin ainda existe e que o token não foi revogado após troca de senha
    const admin = await prisma.admin.findUnique({
      where: { id: request.user.id },
      select: { id: true, tokenVersion: true },
    });

    const versaoToken = request.user.tokenVersion ?? 0;
    if (!admin || admin.tokenVersion !== versaoToken) {
      return reply.code(401).send({ erro: 'Sessão expirada. Faça login novamente.' });
    }
  });
}

// fp() remove o encapsulamento do plugin para que `authenticate` e `@fastify/jwt`
// fiquem visíveis para todas as rotas registradas depois dele.
export const authPlugin = fp(authPluginImpl, {
  name: 'auth-plugin',
});
