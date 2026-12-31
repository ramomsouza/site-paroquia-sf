import type { Prisma } from '@prisma/client';
import type { FastifyInstance } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import { z } from 'zod';

import { prisma } from '../lib/prisma.js';
import { removerImagemDoStorage } from '../lib/storage.js';
import { erroResponseSchema } from '../schemas/common.schema.js';
import {
  atualizarEventoBodySchema,
  criarEventoBodySchema,
  eventoDetalheSchema,
  eventoIdParamsSchema,
  eventoSchema,
  eventoSlugParamsSchema,
  listaEventosResponseSchema,
  listarEventosQuerySchema,
} from '../schemas/evento.schema.js';
import { anexarSufixoSlug, gerarSlug } from '../utils/slugify.js';

export async function eventoRoutes(app: FastifyInstance) {
  const server = app.withTypeProvider<ZodTypeProvider>();

  // ---------- Rotas públicas ----------

  // Lista de eventos publicados ordenados por data de início.
  // Filtros opcionais: ?de=2026-12-01&ate=2026-12-31
  server.get(
    '/',
    {
      schema: {
        querystring: listarEventosQuerySchema,
        response: { 200: listaEventosResponseSchema },
      },
    },
    async (request) => {
      const { de, ate } = request.query;

      const condicoes: Prisma.EventoWhereInput[] = [{ publicado: true }];

      if (de) {
        // Inclui eventos que começam em/após "de" ou ainda estão em andamento em "de"
        condicoes.push({
          OR: [{ inicio: { gte: de } }, { fim: { gte: de } }],
        });
      }

      if (ate) {
        condicoes.push({ inicio: { lte: ate } });
      }

      const eventos = await prisma.evento.findMany({
        where: { AND: condicoes },
        orderBy: { inicio: 'asc' },
      });

      return eventos;
    }
  );

  // Detalhe público por slug, incluindo artigos publicados vinculados
  server.get(
    '/:slug',
    {
      schema: {
        params: eventoSlugParamsSchema,
        response: { 200: eventoDetalheSchema, 404: erroResponseSchema },
      },
    },
    async (request, reply) => {
      const evento = await prisma.evento.findFirst({
        where: { slug: request.params.slug, publicado: true },
        include: {
          artigos: {
            where: { publicado: true },
            select: {
              id: true,
              titulo: true,
              slug: true,
              resumo: true,
              imagemCapa: true,
              dataPublicacao: true,
            },
            orderBy: { dataPublicacao: 'desc' },
          },
        },
      });

      if (!evento) {
        return reply.code(404).send({ erro: 'Evento não encontrado' });
      }

      return evento;
    }
  );

  // ---------- Rotas protegidas (admin) ----------

  server.get(
    '/admin/todos',
    {
      onRequest: [app.authenticate],
      schema: { response: { 200: listaEventosResponseSchema } },
    },
    async () => {
      return prisma.evento.findMany({
        orderBy: [{ inicio: 'desc' }, { criadoEm: 'desc' }],
      });
    }
  );

  server.get(
    '/admin/:id',
    {
      onRequest: [app.authenticate],
      schema: {
        params: eventoIdParamsSchema,
        response: { 200: eventoSchema, 404: erroResponseSchema },
      },
    },
    async (request, reply) => {
      const evento = await prisma.evento.findUnique({ where: { id: request.params.id } });
      if (!evento) {
        return reply.code(404).send({ erro: 'Evento não encontrado' });
      }
      return evento;
    }
  );

  server.post(
    '/',
    {
      onRequest: [app.authenticate],
      schema: {
        body: criarEventoBodySchema,
        response: { 201: eventoSchema, 400: erroResponseSchema },
      },
    },
    async (request, reply) => {
      const { titulo, descricao, inicio, fim, local, imagemCapa, publicado } = request.body;

      let slug = gerarSlug(titulo, 200);
      const existente = await prisma.evento.findUnique({ where: { slug } });
      if (existente || slug === 'admin') slug = anexarSufixoSlug(slug, 220);

      const evento = await prisma.evento.create({
        data: {
          titulo,
          slug,
          descricao,
          inicio,
          fim: fim ?? null,
          local: local ?? null,
          imagemCapa: imagemCapa ?? null,
          publicado,
        },
      });

      return reply.code(201).send(evento);
    }
  );

  server.put(
    '/:id',
    {
      onRequest: [app.authenticate],
      schema: {
        params: eventoIdParamsSchema,
        body: atualizarEventoBodySchema,
        response: { 200: eventoSchema, 400: erroResponseSchema, 404: erroResponseSchema },
      },
    },
    async (request, reply) => {
      const { id } = request.params;
      const dados = request.body;

      const atual = await prisma.evento.findUnique({ where: { id } });
      if (!atual) {
        return reply.code(404).send({ erro: 'Evento não encontrado' });
      }

      const inicioFinal = dados.inicio ?? atual.inicio;
      const fimFinal = dados.fim === undefined ? atual.fim : dados.fim;
      if (fimFinal && fimFinal < inicioFinal) {
        return reply.code(400).send({
          erro: 'A data de término deve ser igual ou posterior à data de início',
        });
      }

      const evento = await prisma.evento.update({
        where: { id },
        data: dados,
      });

      if (
        atual.imagemCapa &&
        dados.imagemCapa !== undefined &&
        dados.imagemCapa !== atual.imagemCapa
      ) {
        await removerImagemDoStorage(atual.imagemCapa, request.log);
      }

      return evento;
    }
  );

  server.delete(
    '/:id',
    {
      onRequest: [app.authenticate],
      schema: {
        params: eventoIdParamsSchema,
        response: { 204: z.null(), 404: erroResponseSchema },
      },
    },
    async (request, reply) => {
      const { id } = request.params;
      const atual = await prisma.evento.findUnique({
        where: { id },
        select: { id: true, imagemCapa: true },
      });

      if (!atual) {
        return reply.code(404).send({ erro: 'Evento não encontrado' });
      }

      await prisma.evento.delete({ where: { id } });
      await removerImagemDoStorage(atual.imagemCapa, request.log);

      return reply.code(204).send(null);
    }
  );
}
