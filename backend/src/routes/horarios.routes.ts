import type { FastifyInstance } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import type { Prisma } from '@prisma/client';
import { z } from 'zod';

import { prisma } from '../lib/prisma.js';
import { erroResponseSchema } from '../schemas/common.schema.js';
import {
  atualizarHorarioBodySchema,
  criarHorarioBodySchema,
  criarHorariosLoteBodySchema,
  horarioIdParamsSchema,
  horarioSchema,
  horariosPorDiaResponseSchema,
  lerGoogleAgendaBodySchema,
  lerGoogleAgendaResponseSchema,
  listarHorariosQuerySchema,
  NOMES_DIAS_SEMANA,
} from '../schemas/horario.schema.js';
import { resolverUrlIcsGoogleAgenda } from '../utils/googleCalendarUrl.js';

const ORDEM_HORARIOS = [{ diaSemana: 'asc' }, { horaInicio: 'asc' }] as const;

export async function horarioRoutes(app: FastifyInstance) {
  const server = app.withTypeProvider<ZodTypeProvider>();

  // ---------- Rota pública ----------

  // Horários ativos agrupados por dia da semana (domingo -> sábado).
  // Filtros opcionais: ?tipo=MISSA&local=Matriz&diaSemana=0&semanaCompleta=true
  server.get(
    '/',
    {
      schema: {
        querystring: listarHorariosQuerySchema,
        response: { 200: horariosPorDiaResponseSchema },
      },
    },
    async (request) => {
      const { tipo, local, diaSemana, semanaCompleta } = request.query;

      const where: Prisma.HorarioWhereInput = {
        ativo: true,
        ...(tipo ? { tipo } : {}),
        ...(diaSemana !== undefined ? { diaSemana } : {}),
        ...(local ? { local: { contains: local, mode: 'insensitive' } } : {}),
      };

      const horarios = await prisma.horario.findMany({
        where,
        orderBy: [...ORDEM_HORARIOS],
        select: {
          id: true,
          tipo: true,
          diaSemana: true,
          horaInicio: true,
          horaFim: true,
          local: true,
          observacao: true,
        },
      });

      const todosOsDias = NOMES_DIAS_SEMANA.map((nome, indiceDia) => ({
        diaSemana: indiceDia,
        nome,
        horarios: horarios
          .filter((h) => h.diaSemana === indiceDia)
          .map(({ diaSemana: _dia, ...resto }) => resto),
      }));

      const diasFiltrados =
        diaSemana !== undefined
          ? todosOsDias.filter((d) => d.diaSemana === diaSemana)
          : semanaCompleta
            ? todosOsDias
            : todosOsDias.filter((dia) => dia.horarios.length > 0);

      return { dias: diasFiltrados };
    }
  );

  // ---------- Rotas protegidas (admin) ----------

  // Lista completa, incluindo horários inativos
  server.get(
    '/admin/todos',
    {
      onRequest: [app.authenticate],
      schema: { response: { 200: z.array(horarioSchema) } },
    },
    async () => {
      return prisma.horario.findMany({ orderBy: [...ORDEM_HORARIOS] });
    }
  );

  server.post(
    '/',
    {
      onRequest: [app.authenticate],
      schema: {
        body: criarHorarioBodySchema,
        response: { 201: horarioSchema, 400: erroResponseSchema },
      },
    },
    async (request, reply) => {
      const horario = await prisma.horario.create({ data: request.body });
      return reply.code(201).send(horario);
    }
  );

  // Criação em lote (múltiplos dias da semana, importação inicial ou Google Agenda)
  server.post(
    '/lote',
    {
      onRequest: [app.authenticate],
      schema: {
        body: criarHorariosLoteBodySchema,
        response: { 201: z.array(horarioSchema), 400: erroResponseSchema },
      },
    },
    async (request, reply) => {
      const { horarios, substituirExistentes } = request.body;

      const criados = await prisma.$transaction(async (tx) => {
        if (substituirExistentes) {
          await tx.horario.deleteMany({});
        }
        return Promise.all(horarios.map((dados) => tx.horario.create({ data: dados })));
      });

      return reply.code(201).send(criados);
    }
  );

  // Busca o feed iCal (.ics) de uma agenda do Google pelo servidor (evita bloqueio de CORS no navegador)
  server.post(
    '/google-agenda/ler',
    {
      onRequest: [app.authenticate],
      config: {
        rateLimit: {
          max: 15,
          timeWindow: '1 minute',
        },
      },
      schema: {
        body: lerGoogleAgendaBodySchema,
        response: {
          200: lerGoogleAgendaResponseSchema,
          400: erroResponseSchema,
          429: erroResponseSchema,
          502: erroResponseSchema,
          504: erroResponseSchema,
        },
      },
    },
    async (request, reply) => {
      let icsUrl: string;
      let calendarId: string;

      try {
        const resolvido = resolverUrlIcsGoogleAgenda(request.body.fonte);
        icsUrl = resolvido.icsUrl;
        calendarId = resolvido.calendarId;
      } catch (err) {
        return reply.code(400).send({
          erro: err instanceof Error ? err.message : 'Link do Google Agenda inválido.',
        });
      }

      try {
        const resposta = await fetch(icsUrl, {
          headers: { Accept: 'text/calendar, text/plain, */*' },
          redirect: 'manual',
          signal: AbortSignal.timeout(15_000),
        });

        if (resposta.status >= 300 && resposta.status < 400) {
          return reply.code(400).send({
            erro: 'A agenda parece estar privada (o Google redirecionou para login). Marque "Disponibilizar ao público" ou envie o arquivo .ics exportado.',
          });
        }

        if (resposta.status === 404) {
          return reply.code(400).send({
            erro: 'Agenda não encontrada ou privada. No Google Agenda, marque "Disponibilizar ao público" nas configurações da agenda ou envie o arquivo .ics exportado.',
          });
        }

        if (!resposta.ok) {
          return reply.code(502).send({
            erro: `O Google Agenda retornou erro (${resposta.status}). Verifique se a agenda está pública.`,
          });
        }

        const LIMITE_ICS_BYTES = 2 * 1024 * 1024; // 2 MB
        const contentLength = Number(resposta.headers.get('content-length') ?? 0);
        if (contentLength > LIMITE_ICS_BYTES) {
          return reply.code(400).send({
            erro: 'O arquivo de agenda excede o limite máximo de 2 MB.',
          });
        }

        const buffer = Buffer.from(await resposta.arrayBuffer());
        if (buffer.byteLength > LIMITE_ICS_BYTES) {
          return reply.code(400).send({
            erro: 'O arquivo de agenda excede o limite máximo de 2 MB.',
          });
        }

        const ics = buffer.toString('utf8');
        if (!ics.includes('BEGIN:VCALENDAR')) {
          return reply.code(400).send({
            erro: 'A resposta recebida não é um calendário válido. Verifique se a agenda está pública ou use o endereço secreto em formato iCal.',
          });
        }

        return { calendarId, ics };
      } catch (err) {
        request.log.error(err);
        const ehTimeout =
          err instanceof Error && (err.name === 'TimeoutError' || err.name === 'AbortError');
        return reply.code(ehTimeout ? 504 : 502).send({
          erro: ehTimeout
            ? 'Tempo esgotado ao conectar ao Google Agenda. Tente novamente.'
            : 'Não foi possível conectar ao Google Agenda no momento.',
        });
      }
    }
  );

  server.put(
    '/:id',
    {
      onRequest: [app.authenticate],
      schema: {
        params: horarioIdParamsSchema,
        body: atualizarHorarioBodySchema,
        response: { 200: horarioSchema, 400: erroResponseSchema, 404: erroResponseSchema },
      },
    },
    async (request, reply) => {
      const { id } = request.params;
      const dados = request.body;

      const atual = await prisma.horario.findUnique({ where: { id } });
      if (!atual) return reply.code(404).send({ erro: 'Horário não encontrado' });

      // Valida o intervalo considerando os valores que já estão salvos
      const horaInicio = dados.horaInicio ?? atual.horaInicio;
      const horaFim = dados.horaFim === undefined ? atual.horaFim : dados.horaFim;
      if (horaFim && horaFim <= horaInicio) {
        return reply.code(400).send({ erro: 'horaFim deve ser depois de horaInicio' });
      }

      return prisma.horario.update({ where: { id }, data: dados });
    }
  );

  server.delete(
    '/:id',
    {
      onRequest: [app.authenticate],
      schema: {
        params: horarioIdParamsSchema,
        response: { 204: z.null(), 404: erroResponseSchema },
      },
    },
    async (request, reply) => {
      const { id } = request.params;

      const atual = await prisma.horario.findUnique({ where: { id }, select: { id: true } });
      if (!atual) return reply.code(404).send({ erro: 'Horário não encontrado' });

      await prisma.horario.delete({ where: { id } });
      return reply.code(204).send(null);
    }
  );
}
