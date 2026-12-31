import type { FastifyInstance } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import { z } from 'zod';

import { prisma } from '../lib/prisma.js';
import { removerImagemDoStorage } from '../lib/storage.js';
import { erroResponseSchema } from '../schemas/common.schema.js';
import {
  atualizarPadreBodySchema,
  criarPadreBodySchema,
  criarPadresLoteBodySchema,
  padreIdParamsSchema,
  padrePublicoSchema,
  padreSchema,
} from '../schemas/padre.schema.js';

const ORDEM_PADRES = [
  { parocoAtual: 'desc' },
  { ordem: 'asc' },
  { criadoEm: 'asc' },
] as const;

export async function padreRoutes(app: FastifyInstance) {
  const server = app.withTypeProvider<ZodTypeProvider>();

  // ---------- Rota pública ----------

  server.get(
    '/',
    {
      schema: {
        response: { 200: z.array(padrePublicoSchema) },
      },
    },
    async () => {
      return prisma.padre.findMany({
        where: { ativo: true },
        orderBy: [...ORDEM_PADRES],
        select: {
          id: true,
          nome: true,
          periodo: true,
          descricao: true,
          citacao: true,
          informacaoExtra: true,
          foto: true,
          parocoAtual: true,
          ordem: true,
        },
      });
    }
  );

  // ---------- Rotas protegidas (admin) ----------

  server.get(
    '/admin/todos',
    {
      onRequest: [app.authenticate],
      schema: { response: { 200: z.array(padreSchema) } },
    },
    async () => {
      return prisma.padre.findMany({ orderBy: [...ORDEM_PADRES] });
    }
  );

  server.post(
    '/',
    {
      onRequest: [app.authenticate],
      schema: {
        body: criarPadreBodySchema,
        response: { 201: padreSchema, 400: erroResponseSchema },
      },
    },
    async (request, reply) => {
      const dados = request.body;

      const criado = await prisma.$transaction(async (tx) => {
        if (dados.parocoAtual) {
          await tx.padre.updateMany({
            where: { parocoAtual: true },
            data: { parocoAtual: false },
          });
        }
        return tx.padre.create({ data: dados });
      });

      return reply.code(201).send(criado);
    }
  );

  server.post(
    '/lote',
    {
      onRequest: [app.authenticate],
      schema: {
        body: criarPadresLoteBodySchema,
        response: { 201: z.array(padreSchema), 400: erroResponseSchema },
      },
    },
    async (request, reply) => {
      const itens = request.body.padres;
      // Garante no máximo um parocoAtual no lote (prevalece o último marcado)
      let ultimoIdxParocoAtual = -1;
      itens.forEach((p, idx) => {
        if (p.parocoAtual) ultimoIdxParocoAtual = idx;
      });

      const normalizados = itens.map((p, idx) => ({
        ...p,
        parocoAtual: idx === ultimoIdxParocoAtual,
      }));

      const criados = await prisma.$transaction(async (tx) => {
        if (ultimoIdxParocoAtual >= 0) {
          await tx.padre.updateMany({
            where: { parocoAtual: true },
            data: { parocoAtual: false },
          });
        }
        return Promise.all(normalizados.map((dados) => tx.padre.create({ data: dados })));
      });

      return reply.code(201).send(criados);
    }
  );

  server.put(
    '/:id',
    {
      onRequest: [app.authenticate],
      schema: {
        params: padreIdParamsSchema,
        body: atualizarPadreBodySchema,
        response: { 200: padreSchema, 400: erroResponseSchema, 404: erroResponseSchema },
      },
    },
    async (request, reply) => {
      const { id } = request.params;
      const dados = request.body;

      const atual = await prisma.padre.findUnique({ where: { id } });
      if (!atual) return reply.code(404).send({ erro: 'Padre não encontrado' });

      const atualizado = await prisma.$transaction(async (tx) => {
        if (dados.parocoAtual === true) {
          await tx.padre.updateMany({
            where: { parocoAtual: true, NOT: { id } },
            data: { parocoAtual: false },
          });
        }
        return tx.padre.update({ where: { id }, data: dados });
      });

      if (atual.foto && dados.foto !== undefined && dados.foto !== atual.foto) {
        await removerImagemDoStorage(atual.foto, request.log);
      }

      return atualizado;
    }
  );

  server.delete(
    '/:id',
    {
      onRequest: [app.authenticate],
      schema: {
        params: padreIdParamsSchema,
        response: { 204: z.null(), 404: erroResponseSchema },
      },
    },
    async (request, reply) => {
      const { id } = request.params;

      const atual = await prisma.padre.findUnique({
        where: { id },
        select: { id: true, foto: true },
      });
      if (!atual) return reply.code(404).send({ erro: 'Padre não encontrado' });

      await prisma.padre.delete({ where: { id } });
      await removerImagemDoStorage(atual.foto, request.log);

      return reply.code(204).send(null);
    }
  );
}
