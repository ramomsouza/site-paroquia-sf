import type { FastifyInstance } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import { z } from 'zod';

import { prisma } from '../lib/prisma.js';
import { removerImagemDoStorage } from '../lib/storage.js';
import { erroResponseSchema } from '../schemas/common.schema.js';
import {
  artigoIdParamsSchema,
  artigoPublicoSchema,
  artigoSchema,
  artigoSlugParamsSchema,
  atualizarArtigoBodySchema,
  criarArtigoBodySchema,
  listaArtigosAdminResponseSchema,
  listaArtigosResponseSchema,
  listaCategoriasResponseSchema,
  listarArtigosAdminQuerySchema,
  listarArtigosQuerySchema,
  CATEGORIAS_ARTIGO,
  ROTULOS_CATEGORIAS,
} from '../schemas/artigo.schema.js';
import { sanitizarConteudoHtml } from '../utils/sanitizeHtml.js';
import { anexarSufixoSlug, gerarSlug } from '../utils/slugify.js';
import type { Prisma } from '@prisma/client';

const SLUGS_RESERVADOS_ARTIGO = new Set(['categorias', 'admin']);

// Campos retornados na listagem pública (evita mandar o "conteudo" inteiro)
const CAMPOS_LISTA = {
  id: true,
  titulo: true,
  slug: true,
  resumo: true,
  imagemCapa: true,
  categoria: true,
  destaque: true,
  dataPublicacao: true,
} as const;

// Campos retornados na listagem administrativa (sem o "conteudo" inteiro)
const CAMPOS_LISTA_ADMIN = {
  ...CAMPOS_LISTA,
  publicado: true,
  criadoEm: true,
  atualizadoEm: true,
} as const;

export async function articleRoutes(app: FastifyInstance) {
  const server = app.withTypeProvider<ZodTypeProvider>();

  // ---------- Rotas públicas ----------

  // Lista de artigos publicados (paginada) — usado na aba de notícias.
  // Filtros opcionais: ?categoria=Avisos&busca=festa&destaque=true
  server.get(
    '/',
    {
      schema: {
        querystring: listarArtigosQuerySchema,
        response: { 200: listaArtigosResponseSchema },
      },
    },
    async (request) => {
      const { pagina, porPagina, categoria, busca, destaque } = request.query;

      const where: Prisma.ArtigoWhereInput = {
        publicado: true,
        ...(categoria ? { categoria } : {}),
        ...(destaque !== undefined ? { destaque } : {}),
        ...(busca
          ? {
              OR: [
                { titulo: { contains: busca, mode: 'insensitive' } },
                { resumo: { contains: busca, mode: 'insensitive' } },
              ],
            }
          : {}),
      };

      const [artigos, total] = await Promise.all([
        prisma.artigo.findMany({
          where,
          select: CAMPOS_LISTA,
          orderBy: [{ dataPublicacao: { sort: 'desc', nulls: 'last' } }, { criadoEm: 'desc' }],
          skip: (pagina - 1) * porPagina,
          take: porPagina,
        }),
        prisma.artigo.count({ where }),
      ]);

      return { artigos, total, pagina, porPagina };
    }
  );

  // Categorias disponíveis (para menus/filtros e para o formulário do admin).
  // Rota estática: o Fastify a prioriza sobre "/:slug".
  server.get(
    '/categorias',
    { schema: { response: { 200: listaCategoriasResponseSchema } } },
    async () => CATEGORIAS_ARTIGO.map((valor) => ({ valor, rotulo: ROTULOS_CATEGORIAS[valor] }))
  );

  // Artigo único por slug — usado na página do artigo (omite autorId)
  server.get(
    '/:slug',
    {
      schema: {
        params: artigoSlugParamsSchema,
        response: { 200: artigoPublicoSchema, 404: erroResponseSchema },
      },
    },
    async (request, reply) => {
      const artigo = await prisma.artigo.findFirst({
        where: { slug: request.params.slug, publicado: true },
      });

      if (!artigo) {
        return reply.code(404).send({ erro: 'Artigo não encontrado' });
      }

      const { autorId: _autorId, ...publico } = artigo;
      return {
        ...publico,
        conteudo: sanitizarConteudoHtml(publico.conteudo),
      };
    }
  );

  // ---------- Rotas protegidas (admin) ----------

  // Lista administrativa paginada (sem "conteudo"), incluindo rascunhos e contadores
  server.get(
    '/admin/todos',
    {
      onRequest: [app.authenticate],
      schema: {
        querystring: listarArtigosAdminQuerySchema,
        response: { 200: listaArtigosAdminResponseSchema },
      },
    },
    async (request) => {
      const { pagina, porPagina, status, categoria, busca } = request.query;

      const where: Prisma.ArtigoWhereInput = {
        ...(status === 'publicados' ? { publicado: true } : {}),
        ...(status === 'rascunhos' ? { publicado: false } : {}),
        ...(status === 'destaques' ? { destaque: true } : {}),
        ...(categoria ? { categoria } : {}),
        ...(busca
          ? {
              OR: [
                { titulo: { contains: busca, mode: 'insensitive' } },
                { resumo: { contains: busca, mode: 'insensitive' } },
              ],
            }
          : {}),
      };

      const [artigos, total, totalGeral, publicados, destaques] = await Promise.all([
        prisma.artigo.findMany({
          where,
          select: CAMPOS_LISTA_ADMIN,
          orderBy: { criadoEm: 'desc' },
          skip: (pagina - 1) * porPagina,
          take: porPagina,
        }),
        prisma.artigo.count({ where }),
        prisma.artigo.count(),
        prisma.artigo.count({ where: { publicado: true } }),
        prisma.artigo.count({ where: { destaque: true } }),
      ]);

      return {
        artigos,
        total,
        pagina,
        porPagina,
        resumo: {
          total: totalGeral,
          publicados,
          rascunhos: totalGeral - publicados,
          destaques,
        },
      };
    }
  );

  server.get(
    '/admin/:id',
    {
      onRequest: [app.authenticate],
      schema: {
        params: artigoIdParamsSchema,
        response: { 200: artigoSchema, 404: erroResponseSchema },
      },
    },
    async (request, reply) => {
      const artigo = await prisma.artigo.findUnique({ where: { id: request.params.id } });
      if (!artigo) return reply.code(404).send({ erro: 'Artigo não encontrado' });
      return artigo;
    }
  );

  server.post(
    '/',
    {
      onRequest: [app.authenticate],
      schema: {
        body: criarArtigoBodySchema,
        response: { 201: artigoSchema, 400: erroResponseSchema },
      },
    },
    async (request, reply) => {
      const {
        titulo,
        resumo,
        conteudo,
        imagemCapa,
        categoria,
        publicado,
        destaque,
        eventoId,
      } = request.body;

      const conteudoLimpo = sanitizarConteudoHtml(conteudo);
      if (!conteudoLimpo.trim()) {
        return reply.code(400).send({ erro: 'Conteúdo é obrigatório' });
      }

      let slug = gerarSlug(titulo, 230);
      const existente = await prisma.artigo.findUnique({ where: { slug } });
      if (existente || SLUGS_RESERVADOS_ARTIGO.has(slug)) {
        slug = anexarSufixoSlug(slug, 250);
      }

      const artigo = await prisma.artigo.create({
        data: {
          titulo,
          slug,
          resumo: resumo ?? null,
          conteudo: conteudoLimpo,
          imagemCapa: imagemCapa ?? null,
          categoria,
          publicado,
          destaque,
          eventoId: eventoId ?? null,
          autorId: request.user.id,
          dataPublicacao: publicado ? new Date() : null,
        },
      });

      return reply.code(201).send(artigo);
    }
  );

  server.put(
    '/:id',
    {
      onRequest: [app.authenticate],
      schema: {
        params: artigoIdParamsSchema,
        body: atualizarArtigoBodySchema,
        response: { 200: artigoSchema, 400: erroResponseSchema, 404: erroResponseSchema },
      },
    },
    async (request, reply) => {
      const { id } = request.params;
      const dados = { ...request.body };

      const atual = await prisma.artigo.findUnique({ where: { id } });
      if (!atual) return reply.code(404).send({ erro: 'Artigo não encontrado' });

      if (dados.conteudo !== undefined) {
        const conteudoLimpo = sanitizarConteudoHtml(dados.conteudo);
        if (!conteudoLimpo.trim()) {
          return reply.code(400).send({ erro: 'Conteúdo é obrigatório' });
        }
        dados.conteudo = conteudoLimpo;
      }

      // Define a data de publicação apenas na primeira vez que o artigo é publicado
      const vaiPublicarPrimeiraVez =
        !atual.publicado && dados.publicado === true && !atual.dataPublicacao;

      const artigo = await prisma.artigo.update({
        where: { id },
        data: {
          ...dados,
          dataPublicacao: vaiPublicarPrimeiraVez ? new Date() : undefined,
        },
      });

      if (
        atual.imagemCapa &&
        dados.imagemCapa !== undefined &&
        dados.imagemCapa !== atual.imagemCapa
      ) {
        await removerImagemDoStorage(atual.imagemCapa, request.log);
      }

      return artigo;
    }
  );

  server.delete(
    '/:id',
    {
      onRequest: [app.authenticate],
      schema: {
        params: artigoIdParamsSchema,
        response: { 204: z.null(), 404: erroResponseSchema },
      },
    },
    async (request, reply) => {
      const { id } = request.params;
      const atual = await prisma.artigo.findUnique({
        where: { id },
        select: { id: true, imagemCapa: true },
      });
      if (!atual) {
        return reply.code(404).send({ erro: 'Artigo não encontrado' });
      }

      await prisma.artigo.delete({ where: { id } });
      await removerImagemDoStorage(atual.imagemCapa, request.log);

      return reply.code(204).send(null);
    }
  );
}
