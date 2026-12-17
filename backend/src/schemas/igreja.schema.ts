import { z } from 'zod';

// Extrai o src caso o admin cole a tag <iframe src="..."> inteira do Google Maps
function extrairUrlEmbedMapa(valor: string): string {
  const limpo = valor.trim();
  if (!limpo) return '';
  const matchSrc = limpo.match(/src=["']([^"']+)["']/i);
  return (matchSrc ? matchSrc[1]! : limpo).trim();
}

const mapaEmbedSchema = z
  .string()
  .transform(extrairUrlEmbedMapa)
  .refine(
    (url) =>
      url === '' ||
      url.startsWith('https://www.google.com/maps/embed') ||
      url.startsWith('https://maps.google.com/'),
    'Use o link de incorporação (Embed) do Google Maps (Compartilhar -> Incorporar um mapa)'
  );

// ---------- Schema base ----------

export const igrejaSchema = z.object({
  id: z.uuid(),
  nome: z.string(),
  slug: z.string(),
  resumoCard: z.string(),
  descricao: z.string(),
  historia: z.string().nullable(),
  horarioMissa: z.string().nullable(),
  endereco: z.string().nullable(),
  distanciaSantuario: z.string().nullable(),
  mapaEmbedUrl: z.string().nullable(),
  imagemCapa: z.string().nullable(),
  galeria: z.array(z.string()),
  oracaoFinal: z.string().nullable(),
  ehMatriz: z.boolean(),
  ordem: z.number().int(),
  ativo: z.boolean(),
  criadoEm: z.coerce.date(),
  atualizadoEm: z.coerce.date(),
});

export const igrejaResumoCardSchema = igrejaSchema.pick({
  id: true,
  nome: true,
  slug: true,
  resumoCard: true,
  imagemCapa: true,
  ehMatriz: true,
  ordem: true,
});

// ---------- Body de criação / edição ----------

export const criarIgrejaBodySchema = z.object({
  nome: z.string().trim().min(3, 'Nome muito curto').max(180),
  slug: z
    .string()
    .trim()
    .regex(/^[a-z0-9-]+$/, 'Slug deve conter apenas letras minúsculas, números e hífens')
    .max(180)
    .optional(),
  resumoCard: z.string().trim().min(3, 'Resumo do card é obrigatório').max(300),
  descricao: z.string().trim().min(5, 'Descrição de apresentação é obrigatória'),
  historia: z.string().nullable().optional(),
  horarioMissa: z.string().trim().max(200).nullable().optional(),
  endereco: z.string().trim().max(300).nullable().optional(),
  distanciaSantuario: z.string().trim().max(120).nullable().optional(),
  mapaEmbedUrl: mapaEmbedSchema.nullable().optional(),
  imagemCapa: z.string().trim().max(1000).nullable().optional(),
  galeria: z.array(z.string().trim().min(1).max(1000)).max(20).default([]),
  oracaoFinal: z.string().trim().max(400).nullable().optional(),
  ehMatriz: z.boolean().default(false),
  ordem: z.number().int().min(0).max(9999).default(0),
  ativo: z.boolean().default(true),
});

// Sem defaults para que PUT parcial não sobrescreva campos omitidos
export const atualizarIgrejaBodySchema = z.object({
  nome: z.string().trim().min(3).max(180).optional(),
  slug: z
    .string()
    .trim()
    .regex(/^[a-z0-9-]+$/, 'Slug inválido')
    .max(180)
    .optional(),
  resumoCard: z.string().trim().min(3).max(300).optional(),
  descricao: z.string().trim().min(5).optional(),
  historia: z.string().nullable().optional(),
  horarioMissa: z.string().trim().max(200).nullable().optional(),
  endereco: z.string().trim().max(300).nullable().optional(),
  distanciaSantuario: z.string().trim().max(120).nullable().optional(),
  mapaEmbedUrl: mapaEmbedSchema.nullable().optional(),
  imagemCapa: z.string().trim().max(1000).nullable().optional(),
  galeria: z.array(z.string().trim().min(1).max(1000)).max(20).optional(),
  oracaoFinal: z.string().trim().max(400).nullable().optional(),
  ehMatriz: z.boolean().optional(),
  ordem: z.number().int().min(0).max(9999).optional(),
  ativo: z.boolean().optional(),
});

export const criarIgrejasLoteBodySchema = z.object({
  igrejas: z.array(criarIgrejaBodySchema).min(1).max(40),
});

// ---------- Params ----------

export const igrejaIdParamsSchema = z.object({
  id: z.uuid('id inválido'),
});

export const igrejaSlugParamsSchema = z.object({
  slug: z.string().min(1),
});

export type CriarIgrejaBody = z.infer<typeof criarIgrejaBodySchema>;
export type AtualizarIgrejaBody = z.infer<typeof atualizarIgrejaBodySchema>;
