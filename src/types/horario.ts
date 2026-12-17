export type TipoHorario = 'MISSA' | 'CONFISSAO' | 'ADORACAO' | 'SECRETARIA' | 'OUTRO';

export interface TipoHorarioInfo {
  valor: TipoHorario;
  rotulo: string;
  rotuloPlural: string;
  icone: string;
}

export const TIPOS_HORARIO: TipoHorarioInfo[] = [
  { valor: 'MISSA', rotulo: 'Missa', rotuloPlural: 'Missas', icone: 'fa-solid fa-church' },
  {
    valor: 'CONFISSAO',
    rotulo: 'Confissão',
    rotuloPlural: 'Confissões',
    icone: 'fa-solid fa-hands-praying',
  },
  { valor: 'ADORACAO', rotulo: 'Adoração', rotuloPlural: 'Adoração', icone: 'fa-solid fa-sun' },
  {
    valor: 'SECRETARIA',
    rotulo: 'Secretaria',
    rotuloPlural: 'Secretaria',
    icone: 'fa-solid fa-door-open',
  },
  { valor: 'OUTRO', rotulo: 'Outro', rotuloPlural: 'Outros', icone: 'fa-solid fa-calendar-check' },
];

export const ROTULOS_TIPO_HORARIO: Record<TipoHorario, string> = {
  MISSA: 'Missa',
  CONFISSAO: 'Confissão',
  ADORACAO: 'Adoração',
  SECRETARIA: 'Secretaria',
  OUTRO: 'Outro',
};

export const ICONES_TIPO_HORARIO: Record<TipoHorario, string> = {
  MISSA: 'fa-solid fa-church',
  CONFISSAO: 'fa-solid fa-hands-praying',
  ADORACAO: 'fa-solid fa-sun',
  SECRETARIA: 'fa-solid fa-door-open',
  OUTRO: 'fa-solid fa-calendar-check',
};

export const NOMES_DIAS_SEMANA = [
  'Domingo',
  'Segunda-feira',
  'Terça-feira',
  'Quarta-feira',
  'Quinta-feira',
  'Sexta-feira',
  'Sábado',
] as const;

export const NOMES_CURTOS_DIAS_SEMANA = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'] as const;

// Comunidades e setores oficiais da Paróquia (usados em sugestões e filtros)
export const LOCAIS_PAROQUIA = [
  'Matriz São Fidélis',
  'Secretaria Paroquial',
  'Capela São Sebastião',
  'Capela São Vicente',
  'Capela Cristo Rei',
  'Capela Santo Amaro',
  'Capela Nossa Senhora dos Milagres',
  'Capela Sagrada Família',
  'Capela Nossa Senhora de Fátima',
  'Capela Santa Rita de Cássia',
  'Capela Nossa Senhora Aparecida',
  'Capela Nossa Senhora do Rosário',
  'Capela Santa Ana',
] as const;

export interface HorarioPublico {
  id: string;
  tipo: TipoHorario;
  horaInicio: string;
  horaFim: string | null;
  local: string | null;
  observacao: string | null;
}

export interface DiaHorarios {
  diaSemana: number;
  nome: string;
  horarios: HorarioPublico[];
}

export interface HorariosPorDiaResponse {
  dias: DiaHorarios[];
}

export interface FiltrosHorarios {
  tipo?: TipoHorario;
  local?: string;
  diaSemana?: number;
  semanaCompleta?: boolean;
}

export interface HorarioAdmin extends HorarioPublico {
  diaSemana: number;
  ativo: boolean;
  criadoEm: string;
  atualizadoEm: string;
}

export interface CriarHorarioInput {
  tipo: TipoHorario;
  diaSemana: number;
  horaInicio: string;
  horaFim?: string | null;
  local?: string | null;
  observacao?: string | null;
  ativo?: boolean;
}

export type AtualizarHorarioInput = Partial<CriarHorarioInput>;

// Horários fixos já documentados nas páginas institucionais do site
// (usados para importação rápida em 1 clique no Admin e fallback quando a API estiver offline)
export const HORARIOS_REFERENCIA_PAROQUIA: CriarHorarioInput[] = [
  // Domingo
  {
    tipo: 'MISSA',
    diaSemana: 0,
    horaInicio: '08:00',
    horaFim: '09:30',
    local: 'Matriz São Fidélis',
  },
  {
    tipo: 'MISSA',
    diaSemana: 0,
    horaInicio: '10:00',
    horaFim: '11:00',
    local: 'Capela São Sebastião',
    observacao: 'Comunidade Ipuca',
  },
  {
    tipo: 'MISSA',
    diaSemana: 0,
    horaInicio: '19:00',
    horaFim: '21:00',
    local: 'Matriz São Fidélis',
  },
  // Segunda a Sexta — Secretaria Paroquial
  ...[1, 2, 3, 4, 5].flatMap((dia) => [
    {
      tipo: 'SECRETARIA' as const,
      diaSemana: dia,
      horaInicio: '08:00',
      horaFim: '12:00',
      local: 'Secretaria Paroquial',
      observacao: 'Atendimento pela manhã',
    },
    {
      tipo: 'SECRETARIA' as const,
      diaSemana: dia,
      horaInicio: '14:00',
      horaFim: '17:00',
      local: 'Secretaria Paroquial',
      observacao: 'Atendimento à tarde',
    },
  ]),
  // Terça-feira — Missa na Matriz
  {
    tipo: 'MISSA',
    diaSemana: 2,
    horaInicio: '18:00',
    horaFim: '19:00',
    local: 'Matriz São Fidélis',
  },
  // Quarta-feira — Missa na Capela Sagrada Família
  {
    tipo: 'MISSA',
    diaSemana: 3,
    horaInicio: '19:00',
    horaFim: '20:00',
    local: 'Capela Sagrada Família',
  },
  // Quinta-feira — Confissões
  {
    tipo: 'CONFISSAO',
    diaSemana: 4,
    horaInicio: '14:00',
    horaFim: '16:00',
    local: 'Matriz São Fidélis',
    observacao: 'Atendimento com o padre na Matriz',
  },
  // Sexta-feira — Confissões
  {
    tipo: 'CONFISSAO',
    diaSemana: 5,
    horaInicio: '09:00',
    horaFim: '11:30',
    local: 'Matriz São Fidélis',
    observacao: 'Atendimento com o padre na Matriz',
  },
  // Sábado — Secretaria e Missas nas Capelas
  {
    tipo: 'SECRETARIA',
    diaSemana: 6,
    horaInicio: '08:00',
    horaFim: '11:30',
    local: 'Secretaria Paroquial',
    observacao: 'Atendimento aos sábados',
  },
  {
    tipo: 'MISSA',
    diaSemana: 6,
    horaInicio: '17:00',
    horaFim: '18:30',
    local: 'Capela Nossa Senhora dos Milagres',
    observacao: 'Valão dos Milagres',
  },
  {
    tipo: 'MISSA',
    diaSemana: 6,
    horaInicio: '19:00',
    horaFim: '20:00',
    local: 'Capela São Vicente',
  },
];

// Garante sempre os 7 dias da semana (0..6) ordenados por horaInicio
export function normalizarSemanaCompleta(dias: DiaHorarios[]): DiaHorarios[] {
  const porDia = new Map<number, HorarioPublico[]>();
  for (const dia of dias) {
    porDia.set(dia.diaSemana, dia.horarios);
  }

  return NOMES_DIAS_SEMANA.map((nome, diaSemana) => {
    const lista = [...(porDia.get(diaSemana) ?? [])].sort((a, b) =>
      a.horaInicio.localeCompare(b.horaInicio)
    );
    return { diaSemana, nome, horarios: lista };
  });
}

// Converte os horários de referência no formato DiaHorarios[] (com filtro opcional)
export function obterSemanaReferencia(tipoFiltro?: TipoHorario): DiaHorarios[] {
  const filtrados = HORARIOS_REFERENCIA_PAROQUIA.filter(
    (item) => !tipoFiltro || item.tipo === tipoFiltro
  );

  return NOMES_DIAS_SEMANA.map((nome, diaSemana) => ({
    diaSemana,
    nome,
    horarios: filtrados
      .filter((h) => h.diaSemana === diaSemana)
      .sort((a, b) => a.horaInicio.localeCompare(b.horaInicio))
      .map((h, idx) => ({
        id: `ref-${diaSemana}-${idx}-${h.horaInicio}`,
        tipo: h.tipo,
        horaInicio: h.horaInicio,
        horaFim: h.horaFim ?? null,
        local: h.local ?? null,
        observacao: h.observacao ?? null,
      })),
  }));
}

export function formatarHoraAtualHHMM(data = new Date()): string {
  const h = String(data.getHours()).padStart(2, '0');
  const m = String(data.getMinutes()).padStart(2, '0');
  return `${h}:${m}`;
}
