import type { FastifyInstance } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import { z } from 'zod';

import { prisma } from '../lib/prisma.js';
import { erroResponseSchema } from '../schemas/common.schema.js';
import {
  atualizarIgrejaBodySchema,
  criarIgrejaBodySchema,
  criarIgrejasLoteBodySchema,
  igrejaIdParamsSchema,
  igrejaResumoCardSchema,
  igrejaSchema,
  igrejaSlugParamsSchema,
} from '../schemas/igreja.schema.js';
import { gerarSlug } from '../utils/slugify.js';

const ORDEM_IGREJAS = [
  { ehMatriz: 'desc' },
  { ordem: 'asc' },
  { nome: 'asc' },
] as const;

export async function igrejaRoutes(app: FastifyInstance) {
  const server = app.withTypeProvider<ZodTypeProvider>();

  // ---------- Rotas públicas ----------

  // Lista resumida para os cards "Nossas Igrejas" na Home
  server.get(
    '/',
    {
      schema: {
        response: { 200: z.array(igrejaResumoCardSchema) },
      },
    },
    async () => {
      return prisma.igreja.findMany({
        where: { ativo: true },
        orderBy: [...ORDEM_IGREJAS],
        select: {
          id: true,
          nome: true,
          slug: true,
          resumoCard: true,
          imagemCapa: true,
          ehMatriz: true,
          ordem: true,
        },
      });
    }
  );

  // Detalhe completo de uma igreja/capela pelo slug
  server.get(
    '/:slug',
    {
      schema: {
        params: igrejaSlugParamsSchema,
        response: { 200: igrejaSchema, 404: erroResponseSchema },
      },
    },
    async (request, reply) => {
      const igreja = await prisma.igreja.findFirst({
        where: { slug: request.params.slug, ativo: true },
      });

      if (!igreja) {
        return reply.code(404).send({ erro: 'Igreja ou capela não encontrada' });
      }

      return igreja;
    }
  );

  // ---------- Rotas protegidas (admin) ----------

  server.get(
    '/admin/todas',
    {
      onRequest: [app.authenticate],
      schema: { response: { 200: z.array(igrejaSchema) } },
    },
    async () => {
      return prisma.igreja.findMany({ orderBy: [...ORDEM_IGREJAS] });
    }
  );

  server.post(
    '/',
    {
      onRequest: [app.authenticate],
      schema: {
        body: criarIgrejaBodySchema,
        response: { 201: igrejaSchema, 400: erroResponseSchema },
      },
    },
    async (request, reply) => {
      const { slug: slugInformado, mapaEmbedUrl, ...resto } = request.body;

      let slug = slugInformado || gerarSlug(resto.nome);
      const existente = await prisma.igreja.findUnique({ where: { slug } });
      if (existente) {
        slug = `${slug}-${Date.now()}`;
      }

      const criada = await prisma.igreja.create({
        data: {
          ...resto,
          slug,
          mapaEmbedUrl: mapaEmbedUrl || null,
        },
      });

      return reply.code(201).send(criada);
    }
  );

  // Importação em lote (faz upsert pelo slug para não duplicar igrejas já existentes)
  server.post(
    '/lote',
    {
      onRequest: [app.authenticate],
      schema: {
        body: criarIgrejasLoteBodySchema,
        response: { 201: z.array(igrejaSchema), 400: erroResponseSchema },
      },
    },
    async (request, reply) => {
      const salvas = await prisma.$transaction(
        request.body.igrejas.map(({ slug: slugInformado, mapaEmbedUrl, ...resto }) => {
          const slug = slugInformado || gerarSlug(resto.nome);
          const dados = {
            ...resto,
            slug,
            mapaEmbedUrl: mapaEmbedUrl || null,
          };
          return prisma.igreja.upsert({
            where: { slug },
            update: dados,
            create: dados,
          });
        })
      );

      return reply.code(201).send(salvas);
    }
  );

  server.put(
    '/:id',
    {
      onRequest: [app.authenticate],
      schema: {
        params: igrejaIdParamsSchema,
        body: atualizarIgrejaBodySchema,
        response: { 200: igrejaSchema, 400: erroResponseSchema, 404: erroResponseSchema },
      },
    },
    async (request, reply) => {
      const { id } = request.params;
      const { mapaEmbedUrl, ...resto } = request.body;

      const atual = await prisma.igreja.findUnique({ where: { id } });
      if (!atual) return reply.code(404).send({ erro: 'Igreja não encontrada' });

      if (resto.slug && resto.slug !== atual.slug) {
        const conflito = await prisma.igreja.findUnique({ where: { slug: resto.slug } });
        if (conflito) {
          return reply.code(400).send({ erro: 'Já existe outra igreja usando esse endereço (slug).' });
        }
      }

      return prisma.igreja.update({
        where: { id },
        data: {
          ...resto,
          ...(mapaEmbedUrl !== undefined ? { mapaEmbedUrl: mapaEmbedUrl || null } : {}),
        },
      });
    }
  );

  server.delete(
    '/:id',
    {
      onRequest: [app.authenticate],
      schema: {
        params: igrejaIdParamsSchema,
        response: { 204: z.null(), 404: erroResponseSchema },
      },
    },
    async (request, reply) => {
      const { id } = request.params;

      const atual = await prisma.igreja.findUnique({ where: { id }, select: { id: true } });
      if (!atual) return reply.code(404).send({ erro: 'Igreja não encontrada' });

      await prisma.igreja.delete({ where: { id } });
      return reply.code(204).send(null);
    }
  );
}
