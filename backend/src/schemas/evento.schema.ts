import { z } from 'zod';
import { urlHttpSchema } from '../utils/urlSeguro.js';

const REGEX_DATA_APENAS = /^\d{4}-\d{2}-\d{2}$/;

/**
 * Converte parâmetro de data para Date.
 * Se vier no formato YYYY-MM-DD (sem hora):
 * - modo "inicio": 00:00:00.000 em Brasília (UTC-3)
 * - modo "fim": 23:59:59.999 em Brasília (UTC-3), incluindo todos os eventos do dia final
 */
function parseDataFiltro(valor: unknown, modo: 'inicio' | 'fim'): unknown {
  if (typeof valor === 'string') {
    const limpo = valor.trim();
    if (REGEX_DATA_APENAS.test(limpo)) {
      return modo === 'inicio'
        ? new Date(`${limpo}T00:00:00.000-03:00`)
        : new Date(`${limpo}T23:59:59.999-03:00`);
    }
  }
  return valor;
}

// ---------- Schema base ----------

export const eventoSchema = z.object({
  id: z.uuid(),
  titulo: z.string(),
  slug: z.string(),
  descricao: z.string(),
  inicio: z.coerce.date(),
  fim: z.coerce.date().nullable(),
  local: z.string().nullable(),
  imagemCapa: z.string().nullable(),
  publicado: z.boolean(),
  criadoEm: z.coerce.date(),
  atualizadoEm: z.coerce.date(),
});

// Artigos vinculados retornados no detalhe público do evento
export const artigoVinculadoSchema = z.object({
  id: z.uuid(),
  titulo: z.string(),
  slug: z.string(),
  resumo: z.string().nullable(),
  imagemCapa: z.string().nullable(),
  dataPublicacao: z.coerce.date().nullable(),
});

export const eventoDetalheSchema = eventoSchema.extend({
  artigos: z.array(artigoVinculadoSchema).default([]),
});

// ---------- Body de criação ----------

export const criarEventoBodySchema = z
  .object({
    titulo: z.string().trim().min(3, 'Título muito curto').max(200),
    descricao: z.string().trim().min(1, 'Descrição é obrigatória').max(10000),
    inicio: z.coerce.date({ error: 'Data/hora de início inválida' }),
    fim: z.coerce.date({ error: 'Data/hora de término inválida' }).nullable().optional(),
    local: z.string().trim().max(200).nullable().optional(),
    imagemCapa: urlHttpSchema.nullable().optional(),
    publicado: z.boolean().default(false),
  })
  .refine((dados) => !dados.fim || dados.fim >= dados.inicio, {
    message: 'A data de término deve ser igual ou posterior à data de início',
    path: ['fim'],
  });

// ---------- Body de edição (tudo opcional, sem defaults) ----------

export const atualizarEventoBodySchema = z.object({
  titulo: z.string().trim().min(3, 'Título muito curto').max(200).optional(),
  descricao: z.string().trim().min(1, 'Descrição é obrigatória').max(10000).optional(),
  inicio: z.coerce.date({ error: 'Data/hora de início inválida' }).optional(),
  fim: z.coerce.date({ error: 'Data/hora de término inválida' }).nullable().optional(),
  local: z.string().trim().max(200).nullable().optional(),
  imagemCapa: urlHttpSchema.nullable().optional(),
  publicado: z.boolean().optional(),
});

// ---------- Params ----------

export const eventoIdParamsSchema = z.object({
  id: z.uuid('id inválido'),
});

export const eventoSlugParamsSchema = z.object({
  slug: z.string().min(1),
});

// ---------- Querystring de listagem pública ----------

export const listarEventosQuerySchema = z.object({
  de: z.preprocess(
    (v) => parseDataFiltro(v, 'inicio'),
    z.coerce.date({ error: 'Parâmetro "de" inválido' }).optional()
  ),
  ate: z.preprocess(
    (v) => parseDataFiltro(v, 'fim'),
    z.coerce.date({ error: 'Parâmetro "ate" inválido' }).optional()
  ),
});

export const listaEventosResponseSchema = z.array(eventoSchema);

export type CriarEventoBody = z.infer<typeof criarEventoBodySchema>;
export type AtualizarEventoBody = z.infer<typeof atualizarEventoBodySchema>;
