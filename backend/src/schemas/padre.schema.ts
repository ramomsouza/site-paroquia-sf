import { z } from 'zod';
import { urlImagemFlexivelSchema } from '../utils/urlSeguro.js';

// ---------- Schema base ----------

export const padreSchema = z.object({
  id: z.uuid(),
  nome: z.string(),
  periodo: z.string(),
  descricao: z.string(),
  citacao: z.string().nullable(),
  informacaoExtra: z.string().nullable(),
  foto: z.string().nullable(),
  parocoAtual: z.boolean(),
  ordem: z.number().int(),
  ativo: z.boolean(),
  criadoEm: z.coerce.date(),
  atualizadoEm: z.coerce.date(),
});

export const padrePublicoSchema = padreSchema.pick({
  id: true,
  nome: true,
  periodo: true,
  descricao: true,
  citacao: true,
  informacaoExtra: true,
  foto: true,
  parocoAtual: true,
  ordem: true,
});

// ---------- Body de criação / edição ----------

export const criarPadreBodySchema = z.object({
  nome: z.string().trim().min(3, 'Nome muito curto').max(150),
  periodo: z.string().trim().min(2, 'Informe o período ou cargo (ex: Pároco Atual)').max(120),
  descricao: z.string().trim().min(5, 'Descrição é obrigatória'),
  citacao: z.string().trim().max(300).nullable().optional(),
  informacaoExtra: z.string().trim().max(300).nullable().optional(),
  foto: urlImagemFlexivelSchema.nullable().optional(),
  parocoAtual: z.boolean().default(false),
  ordem: z.number().int().min(0).max(9999).default(0),
  ativo: z.boolean().default(true),
});

// Sem defaults para que PUT parcial não sobrescreva campos omitidos
export const atualizarPadreBodySchema = z.object({
  nome: z.string().trim().min(3, 'Nome muito curto').max(150).optional(),
  periodo: z.string().trim().min(2).max(120).optional(),
  descricao: z.string().trim().min(5).optional(),
  citacao: z.string().trim().max(300).nullable().optional(),
  informacaoExtra: z.string().trim().max(300).nullable().optional(),
  foto: urlImagemFlexivelSchema.nullable().optional(),
  parocoAtual: z.boolean().optional(),
  ordem: z.number().int().min(0).max(9999).optional(),
  ativo: z.boolean().optional(),
});

export const criarPadresLoteBodySchema = z.object({
  padres: z.array(criarPadreBodySchema).min(1).max(50),
});

// ---------- Params ----------

export const padreIdParamsSchema = z.object({
  id: z.uuid('id inválido'),
});

export type CriarPadreBody = z.infer<typeof criarPadreBodySchema>;
export type AtualizarPadreBody = z.infer<typeof atualizarPadreBodySchema>;
