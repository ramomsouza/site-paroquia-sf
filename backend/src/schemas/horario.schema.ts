import { z } from 'zod';

// ---------- Constantes ----------

export const TIPOS_HORARIO = ['MISSA', 'CONFISSAO', 'ADORACAO', 'SECRETARIA', 'OUTRO'] as const;

export const NOMES_DIAS_SEMANA = [
  'Domingo',
  'Segunda-feira',
  'Terça-feira',
  'Quarta-feira',
  'Quinta-feira',
  'Sexta-feira',
  'Sábado',
] as const;

const diaSemanaSchema = z
  .number()
  .int()
  .min(0, 'diaSemana deve ser de 0 (domingo) a 6 (sábado)')
  .max(6, 'diaSemana deve ser de 0 (domingo) a 6 (sábado)');

// "HH:MM" em 24h (00:00 a 23:59)
const horaSchema = z
  .string()
  .regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Hora deve estar no formato HH:MM (ex: 07:30)');

// ---------- Schema base ----------

export const horarioSchema = z.object({
  id: z.uuid(),
  tipo: z.enum(TIPOS_HORARIO),
  diaSemana: z.number().int(),
  horaInicio: z.string(),
  horaFim: z.string().nullable(),
  local: z.string().nullable(),
  observacao: z.string().nullable(),
  ativo: z.boolean(),
  criadoEm: z.coerce.date(),
  atualizadoEm: z.coerce.date(),
});

// Versão pública (sem campos de controle interno)
export const horarioPublicoSchema = horarioSchema.pick({
  id: true,
  tipo: true,
  horaInicio: true,
  horaFim: true,
  local: true,
  observacao: true,
});

// ---------- Body de criação / edição ----------

const horaFimDepoisDoInicio = (dados: { horaInicio?: string; horaFim?: string | null }) =>
  !dados.horaInicio || !dados.horaFim || dados.horaFim > dados.horaInicio;

const mensagemHoraFim = {
  message: 'horaFim deve ser depois de horaInicio',
  path: ['horaFim'],
};

export const criarHorarioBodySchema = z
  .object({
    tipo: z.enum(TIPOS_HORARIO),
    diaSemana: diaSemanaSchema,
    horaInicio: horaSchema,
    horaFim: horaSchema.nullable().optional(),
    local: z.string().trim().max(150).nullable().optional(),
    observacao: z.string().trim().max(300).nullable().optional(),
    ativo: z.boolean().default(true),
  })
  .refine(horaFimDepoisDoInicio, mensagemHoraFim);

// Sem defaults para que um PUT parcial não sobrescreva campos omitidos (ex: ativo)
export const atualizarHorarioBodySchema = z
  .object({
    tipo: z.enum(TIPOS_HORARIO).optional(),
    diaSemana: diaSemanaSchema.optional(),
    horaInicio: horaSchema.optional(),
    horaFim: horaSchema.nullable().optional(),
    local: z.string().trim().max(150).nullable().optional(),
    observacao: z.string().trim().max(300).nullable().optional(),
    ativo: z.boolean().optional(),
  })
  .refine(horaFimDepoisDoInicio, mensagemHoraFim);

// Criação em lote (ex: mesmo horário em vários dias da semana ou importação do Google Agenda)
export const criarHorariosLoteBodySchema = z.object({
  horarios: z
    .array(criarHorarioBodySchema)
    .min(1, 'Informe pelo menos 1 horário')
    .max(80, 'Máximo de 80 horários por lote'),
  // Quando true, substitui todos os horários anteriores pelo novo lote na mesma transação
  substituirExistentes: z.boolean().optional(),
});

export const lerGoogleAgendaBodySchema = z.object({
  fonte: z.string().trim().min(3, 'Informe o link ou ID do Google Agenda').max(1500),
});

export const lerGoogleAgendaResponseSchema = z.object({
  calendarId: z.string(),
  ics: z.string(),
});

// ---------- Params / Query ----------

export const horarioIdParamsSchema = z.object({
  id: z.uuid('id inválido'),
});

export const listarHorariosQuerySchema = z.object({
  tipo: z.enum(TIPOS_HORARIO).optional(),
  local: z.string().trim().min(1).max(150).optional(),
  diaSemana: z.coerce.number().int().min(0).max(6).optional(),
  semanaCompleta: z
    .enum(['true', 'false'])
    .transform((valor) => valor === 'true')
    .optional(),
});

// ---------- Respostas ----------

// Agrupado por dia da semana, pronto para montar a tela e o carrossel de horários
export const horariosPorDiaResponseSchema = z.object({
  dias: z.array(
    z.object({
      diaSemana: z.number().int(),
      nome: z.string(),
      horarios: z.array(horarioPublicoSchema),
    })
  ),
});

export type CriarHorarioBody = z.infer<typeof criarHorarioBodySchema>;
export type AtualizarHorarioBody = z.infer<typeof atualizarHorarioBodySchema>;
