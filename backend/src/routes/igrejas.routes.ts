import type { FastifyInstance } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import { z } from 'zod';

import { prisma } from '../lib/prisma.js';
import { removerImagemDoStorage } from '../lib/storage.js';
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
import { anexarSufixoSlug, gerarSlug } from '../utils/slugify.js';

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

      let slug = slugInformado || gerarSlug(resto.nome, 160);
      const existente = await prisma.igreja.findUnique({ where: { slug } });
      if (existente || slug === 'admin') {
        slug = anexarSufixoSlug(slug, 180);
      }

      const criada = await prisma.$transaction(async (tx) => {
        if (resto.ehMatriz) {
          await tx.igreja.updateMany({
            where: { ehMatriz: true },
            data: { ehMatriz: false },
          });
        }
        return tx.igreja.create({
          data: {
            ...resto,
            slug,
            mapaEmbedUrl: mapaEmbedUrl || null,
          },
        });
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
      const itens = request.body.igrejas;
      let ultimoIdxMatriz = -1;
      itens.forEach((ig, idx) => {
        if (ig.ehMatriz) ultimoIdxMatriz = idx;
      });

      const salvas = await prisma.$transaction(async (tx) => {
        if (ultimoIdxMatriz >= 0) {
          await tx.igreja.updateMany({
            where: { ehMatriz: true },
            data: { ehMatriz: false },
          });
        }

        const resultados = [];
        for (let idx = 0; idx < itens.length; idx++) {
          const { slug: slugInformado, mapaEmbedUrl, ...resto } = itens[idx]!;
          const slug = slugInformado || gerarSlug(resto.nome, 160);
          const dados = {
            ...resto,
            ehMatriz: idx === ultimoIdxMatriz,
            slug,
            mapaEmbedUrl: mapaEmbedUrl || null,
          };
          const salva = await tx.igreja.upsert({
            where: { slug },
            update: dados,
            create: dados,
          });
          resultados.push(salva);
        }
        return resultados;
      });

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
        response: {
          200: igrejaSchema,
          400: erroResponseSchema,
          404: erroResponseSchema,
          409: erroResponseSchema,
        },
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
          return reply
            .code(409)
            .send({ erro: 'Já existe outra igreja usando esse endereço (slug).' });
        }
      }

      const atualizada = await prisma.$transaction(async (tx) => {
        if (resto.ehMatriz === true) {
          await tx.igreja.updateMany({
            where: { ehMatriz: true, NOT: { id } },
            data: { ehMatriz: false },
          });
        }
        return tx.igreja.update({
          where: { id },
          data: {
            ...resto,
            ...(mapaEmbedUrl !== undefined ? { mapaEmbedUrl: mapaEmbedUrl || null } : {}),
          },
        });
      });

      // Remove imagens órfãs que deixaram de ser referenciadas por esta igreja
      const urlsAtuais = new Set<string>(atualizada.galeria);
      if (atualizada.imagemCapa) urlsAtuais.add(atualizada.imagemCapa);

      const urlsAnteriores = new Set<string>(atual.galeria);
      if (atual.imagemCapa) urlsAnteriores.add(atual.imagemCapa);

      for (const urlAntiga of urlsAnteriores) {
        if (!urlsAtuais.has(urlAntiga)) {
          await removerImagemDoStorage(urlAntiga, request.log);
        }
      }

      return atualizada;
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

      const atual = await prisma.igreja.findUnique({
        where: { id },
        select: { id: true, imagemCapa: true, galeria: true },
      });
      if (!atual) return reply.code(404).send({ erro: 'Igreja não encontrada' });

      await prisma.igreja.delete({ where: { id } });

      const urlsRemover = new Set<string>(atual.galeria);
      if (atual.imagemCapa) urlsRemover.add(atual.imagemCapa);
      for (const url of urlsRemover) {
        await removerImagemDoStorage(url, request.log);
      }

      return reply.code(204).send(null);
    }
  );
}
