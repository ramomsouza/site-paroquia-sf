import { z } from 'zod';
import { urlHttpSchema } from '../utils/urlSeguro.js';

// ---------- Categorias fixas ----------
// Mantidas no código (coluna continua VARCHAR) para não quebrar artigos
// antigos que tenham sido salvos com outra grafia.

export const CATEGORIAS_ARTIGO = ['Noticias', 'Avisos', 'Liturgia', 'Pastorais', 'Eventos'] as const;

export const ROTULOS_CATEGORIAS: Record<(typeof CATEGORIAS_ARTIGO)[number], string> = {
  Noticias: 'Notícias',
  Avisos: 'Avisos',
  Liturgia: 'Liturgia',
  Pastorais: 'Pastorais',
  Eventos: 'Eventos',
};

export const categoriaArtigoSchema = z.enum(CATEGORIAS_ARTIGO, {
  error: `Categoria inválida. Use: ${CATEGORIAS_ARTIGO.join(', ')}`,
});

// ---------- Schema base (o que um artigo tem) ----------

export const artigoSchema = z.object({
  id: z.uuid(),
  titulo: z.string(),
  slug: z.string(),
  resumo: z.string().nullable(),
  conteudo: z.string(),
  imagemCapa: z.string().nullable(),
  categoria: z.string(),
  publicado: z.boolean(),
  destaque: z.boolean(),
  autorId: z.uuid().nullable(),
  eventoId: z.uuid().nullable().optional(),
  dataPublicacao: z.coerce.date().nullable(),
  criadoEm: z.coerce.date(),
  atualizadoEm: z.coerce.date(),
});

// Versão pública individual (omite autorId para não expor UUID interno de admin)
export const artigoPublicoSchema = artigoSchema.omit({ autorId: true });

// Versão resumida usada na listagem pública (sem o conteúdo inteiro)
export const artigoResumoSchema = artigoSchema.pick({
  id: true,
  titulo: true,
  slug: true,
  resumo: true,
  imagemCapa: true,
  categoria: true,
  destaque: true,
  dataPublicacao: true,
});

// Versão resumida usada na listagem do painel admin (sem o conteúdo inteiro)
export const artigoAdminResumoSchema = artigoSchema.pick({
  id: true,
  titulo: true,
  slug: true,
  resumo: true,
  imagemCapa: true,
  categoria: true,
  publicado: true,
  destaque: true,
  dataPublicacao: true,
  criadoEm: true,
  atualizadoEm: true,
});

// ---------- Body de criação ----------

export const criarArtigoBodySchema = z.object({
  titulo: z.string().trim().min(3, 'Título muito curto').max(250),
  resumo: z.string().trim().max(500).nullable().optional(),
  conteudo: z.string().trim().min(1, 'Conteúdo é obrigatório'),
  imagemCapa: urlHttpSchema.nullable().optional(),
  categoria: categoriaArtigoSchema.default('Noticias'),
  publicado: z.boolean().default(false),
  destaque: z.boolean().default(false),
  eventoId: z.uuid('eventoId inválido').nullable().optional(),
});

// ---------- Body de edição (tudo opcional) ----------

// Sem defaults: campo ausente no PUT não deve sobrescrever o valor salvo
export const atualizarArtigoBodySchema = z.object({
  titulo: z.string().trim().min(3, 'Título muito curto').max(250).optional(),
  resumo: z.string().trim().max(500).nullable().optional(),
  conteudo: z.string().trim().min(1, 'Conteúdo é obrigatório').optional(),
  imagemCapa: urlHttpSchema.nullable().optional(),
  categoria: categoriaArtigoSchema.optional(),
  publicado: z.boolean().optional(),
  destaque: z.boolean().optional(),
  eventoId: z.uuid('eventoId inválido').nullable().optional(),
});

// ---------- Params ----------

export const artigoIdParamsSchema = z.object({
  id: z.uuid('id inválido'),
});

export const artigoSlugParamsSchema = z.object({
  slug: z.string().min(1),
});

// ---------- Querystring de listagem ----------

export const listarArtigosQuerySchema = z.object({
  pagina: z.coerce.number().int().min(1).default(1),
  porPagina: z.coerce.number().int().min(1).max(50).default(9),
  categoria: categoriaArtigoSchema.optional(),
  // Busca no título e no resumo (sem diferenciar maiúsculas)
  busca: z.string().trim().min(2, 'Busca precisa de pelo menos 2 letras').max(100).optional(),
  // ?destaque=true -> só artigos marcados para o banner da home
  destaque: z
    .enum(['true', 'false'])
    .transform((valor) => valor === 'true')
    .optional(),
});

export const listarArtigosAdminQuerySchema = z.object({
  pagina: z.coerce.number().int().min(1).default(1),
  porPagina: z.coerce.number().int().min(1).max(50).default(15),
  status: z.enum(['todos', 'publicados', 'rascunhos', 'destaques']).default('todos'),
  categoria: categoriaArtigoSchema.optional(),
  busca: z.string().trim().min(1).max(100).optional(),
});

export const listaCategoriasResponseSchema = z.array(
  z.object({ valor: z.string(), rotulo: z.string() })
);

// ---------- Respostas ----------

export const listaArtigosResponseSchema = z.object({
  artigos: z.array(artigoResumoSchema),
  total: z.number(),
  pagina: z.number(),
  porPagina: z.number(),
});

export const resumoArtigosAdminSchema = z.object({
  total: z.number(),
  publicados: z.number(),
  rascunhos: z.number(),
  destaques: z.number(),
});

export const listaArtigosAdminResponseSchema = z.object({
  artigos: z.array(artigoAdminResumoSchema),
  total: z.number(),
  pagina: z.number(),
  porPagina: z.number(),
  resumo: resumoArtigosAdminSchema,
});

export type CriarArtigoBody = z.infer<typeof criarArtigoBodySchema>;
export type AtualizarArtigoBody = z.infer<typeof atualizarArtigoBodySchema>;
