import { randomUUID } from 'node:crypto';

export interface AdminRecord {
  id: string;
  nome: string;
  email: string;
  senhaHash: string;
  tokenVersion: number;
  criadoEm: Date;
}

export interface ArtigoRecord {
  id: string;
  titulo: string;
  slug: string;
  resumo: string | null;
  conteudo: string;
  imagemCapa: string | null;
  categoria: string;
  publicado: boolean;
  destaque: boolean;
  autorId: string | null;
  eventoId: string | null;
  dataPublicacao: Date | null;
  criadoEm: Date;
  atualizadoEm: Date;
}

export interface EventoRecord {
  id: string;
  titulo: string;
  slug: string;
  descricao: string;
  inicio: Date;
  fim: Date | null;
  local: string | null;
  imagemCapa: string | null;
  publicado: boolean;
  criadoEm: Date;
  atualizadoEm: Date;
}

export interface HorarioRecord {
  id: string;
  tipo: 'MISSA' | 'CONFISSAO' | 'ADORACAO' | 'SECRETARIA' | 'OUTRO';
  diaSemana: number;
  horaInicio: string;
  horaFim: string | null;
  local: string | null;
  observacao: string | null;
  ativo: boolean;
  criadoEm: Date;
  atualizadoEm: Date;
}

type WhereObject = Record<string, unknown>;
type OrderByEntry = Record<string, 'asc' | 'desc' | { sort: 'asc' | 'desc'; nulls?: 'first' | 'last' }>;

function aplicarSelect<T extends Record<string, unknown>>(
  registro: T,
  select?: Record<string, boolean>
): Record<string, unknown> {
  if (!select) return { ...registro };
  const resultado: Record<string, unknown> = {};
  for (const [chave, ativo] of Object.entries(select)) {
    if (ativo) resultado[chave] = registro[chave];
  }
  return resultado;
}

function correspondeWhere(registro: Record<string, unknown>, where?: WhereObject): boolean {
  if (!where) return true;

  for (const [chave, condicao] of Object.entries(where)) {
    if (condicao === undefined) continue;

    if (chave === 'OR' && Array.isArray(condicao)) {
      if (!condicao.some((sub) => correspondeWhere(registro, sub as WhereObject))) {
        return false;
      }
      continue;
    }

    if (chave === 'AND' && Array.isArray(condicao)) {
      if (!condicao.every((sub) => correspondeWhere(registro, sub as WhereObject))) {
        return false;
      }
      continue;
    }

    const valor = registro[chave];
    if (condicao !== null && typeof condicao === 'object' && !(condicao instanceof Date)) {
      const filtro = condicao as {
        contains?: string;
        mode?: string;
        gte?: Date | number;
        lte?: Date | number;
      };
      if (filtro.contains !== undefined) {
        if (typeof valor !== 'string') return false;
        const a = filtro.mode === 'insensitive' ? valor.toLowerCase() : valor;
        const b = filtro.mode === 'insensitive' ? filtro.contains.toLowerCase() : filtro.contains;
        if (!a.includes(b)) return false;
        continue;
      }
      if (filtro.gte !== undefined) {
        if (valor === null || valor === undefined) return false;
        const va = valor instanceof Date ? valor.getTime() : (valor as number);
        const vb = filtro.gte instanceof Date ? filtro.gte.getTime() : filtro.gte;
        if (va < vb) return false;
      }
      if (filtro.lte !== undefined) {
        if (valor === null || valor === undefined) return false;
        const va = valor instanceof Date ? valor.getTime() : (valor as number);
        const vb = filtro.lte instanceof Date ? filtro.lte.getTime() : filtro.lte;
        if (va > vb) return false;
      }
      if (filtro.gte !== undefined || filtro.lte !== undefined) {
        continue;
      }
    }

    if (valor !== condicao) return false;
  }

  return true;
}

function ordenarRegistros<T extends Record<string, unknown>>(
  lista: T[],
  orderBy?: OrderByEntry | OrderByEntry[]
): T[] {
  if (!orderBy) return [...lista];
  const criterios = Array.isArray(orderBy) ? orderBy : [orderBy];

  return [...lista].sort((a, b) => {
    for (const criterio of criterios) {
      const [campo, dirRaw] = Object.entries(criterio)[0] ?? [];
      if (!campo || !dirRaw) continue;
      const direcao = typeof dirRaw === 'string' ? dirRaw : dirRaw.sort;
      const nulls = typeof dirRaw === 'string' ? 'last' : (dirRaw.nulls ?? 'last');

      const va = a[campo];
      const vb = b[campo];

      if (va === vb) continue;
      if (va === null || va === undefined) return nulls === 'first' ? -1 : 1;
      if (vb === null || vb === undefined) return nulls === 'first' ? 1 : -1;

      const ta = va instanceof Date ? va.getTime() : va;
      const tb = vb instanceof Date ? vb.getTime() : vb;
      const cmp = ta < tb ? -1 : 1;
      return direcao === 'asc' ? cmp : -cmp;
    }
    return 0;
  });
}

function erroPrismaP2025() {
  const err = new Error('Registro não encontrado') as Error & { code: string };
  err.code = 'P2025';
  return err;
}

export interface MockState {
  admins: AdminRecord[];
  artigos: ArtigoRecord[];
  horarios: HorarioRecord[];
  eventos: EventoRecord[];
  storageRemovidos: Array<{ bucket: string; paths: string[] }>;
  storageErro: { message: string } | null;
  storageLancarErro: Error | null;
  resetar: () => void;
}

export function instalarMocks(): MockState {
  const state: MockState = {
    admins: [],
    artigos: [],
    horarios: [],
    eventos: [],
    storageRemovidos: [],
    storageErro: null,
    storageLancarErro: null,
    resetar() {
      this.admins = [];
      this.artigos = [];
      this.horarios = [];
      this.eventos = [];
      this.storageRemovidos = [];
      this.storageErro = null;
      this.storageLancarErro = null;
    },
  };

  let sequencia = 0;
  const proximaData = () => new Date(Date.UTC(2026, 11, 1, 12, 0, sequencia++));

  const mockPrisma = {
    admin: {
      async findUnique({
        where,
        select,
      }: {
        where: { id?: string; email?: string };
        select?: Record<string, boolean>;
      }) {
        const achado = state.admins.find(
          (a) =>
            (where.id !== undefined && a.id === where.id) ||
            (where.email !== undefined && a.email === where.email)
        );
        if (!achado) return null;
        return aplicarSelect(achado as unknown as Record<string, unknown>, select);
      },
      async update({ where, data }: { where: { id: string }; data: Partial<AdminRecord> }) {
        const idx = state.admins.findIndex((a) => a.id === where.id);
        if (idx === -1) throw erroPrismaP2025();
        const atualizado = { ...state.admins[idx]!, ...data };
        state.admins[idx] = atualizado;
        return { ...atualizado };
      },
    },

    artigo: {
      async findMany(args?: {
        where?: WhereObject;
        select?: Record<string, boolean>;
        orderBy?: OrderByEntry | OrderByEntry[];
        skip?: number;
        take?: number;
      }) {
        let lista = state.artigos.filter((a) =>
          correspondeWhere(a as unknown as Record<string, unknown>, args?.where)
        );
        lista = ordenarRegistros(
          lista as unknown as Array<Record<string, unknown>>,
          args?.orderBy
        ) as unknown as ArtigoRecord[];
        const inicio = args?.skip ?? 0;
        const fim = args?.take !== undefined ? inicio + args.take : undefined;
        return lista
          .slice(inicio, fim)
          .map((a) => aplicarSelect(a as unknown as Record<string, unknown>, args?.select));
      },
      async count(args?: { where?: WhereObject }) {
        return state.artigos.filter((a) =>
          correspondeWhere(a as unknown as Record<string, unknown>, args?.where)
        ).length;
      },
      async findUnique(args: {
        where: { id?: string; slug?: string };
        select?: Record<string, boolean>;
      }) {
        const achado = state.artigos.find(
          (a) =>
            (args.where.id !== undefined && a.id === args.where.id) ||
            (args.where.slug !== undefined && a.slug === args.where.slug)
        );
        if (!achado) return null;
        return aplicarSelect(achado as unknown as Record<string, unknown>, args.select);
      },
      async findFirst(args: { where?: WhereObject; select?: Record<string, boolean> }) {
        const achado = state.artigos.find((a) =>
          correspondeWhere(a as unknown as Record<string, unknown>, args.where)
        );
        if (!achado) return null;
        return aplicarSelect(achado as unknown as Record<string, unknown>, args.select);
      },
      async create(args: { data: Partial<ArtigoRecord> }) {
        const agora = proximaData();
        const novo: ArtigoRecord = {
          id: args.data.id ?? randomUUID(),
          titulo: args.data.titulo ?? '',
          slug: args.data.slug ?? '',
          resumo: args.data.resumo ?? null,
          conteudo: args.data.conteudo ?? '',
          imagemCapa: args.data.imagemCapa ?? null,
          categoria: args.data.categoria ?? 'Noticias',
          publicado: args.data.publicado ?? false,
          destaque: args.data.destaque ?? false,
          autorId: args.data.autorId ?? null,
          eventoId: args.data.eventoId ?? null,
          dataPublicacao: args.data.dataPublicacao ?? null,
          criadoEm: args.data.criadoEm ?? agora,
          atualizadoEm: args.data.atualizadoEm ?? agora,
        };
        state.artigos.push(novo);
        return { ...novo };
      },
      async update(args: { where: { id: string }; data: Partial<ArtigoRecord> }) {
        const idx = state.artigos.findIndex((a) => a.id === args.where.id);
        if (idx === -1) throw erroPrismaP2025();
        const atual = state.artigos[idx]!;
        const patch: Partial<ArtigoRecord> = {};
        for (const [k, v] of Object.entries(args.data)) {
          if (v !== undefined) {
            (patch as Record<string, unknown>)[k] = v;
          }
        }
        const atualizado: ArtigoRecord = {
          ...atual,
          ...patch,
          atualizadoEm: proximaData(),
        };
        state.artigos[idx] = atualizado;
        return { ...atualizado };
      },
      async delete(args: { where: { id: string } }) {
        const idx = state.artigos.findIndex((a) => a.id === args.where.id);
        if (idx === -1) throw erroPrismaP2025();
        const [removido] = state.artigos.splice(idx, 1);
        return { ...removido };
      },
    },

    horario: {
      async findMany(args?: {
        where?: WhereObject;
        select?: Record<string, boolean>;
        orderBy?: OrderByEntry | OrderByEntry[];
      }) {
        let lista = state.horarios.filter((h) =>
          correspondeWhere(h as unknown as Record<string, unknown>, args?.where)
        );
        lista = ordenarRegistros(
          lista as unknown as Array<Record<string, unknown>>,
          args?.orderBy
        ) as unknown as HorarioRecord[];
        return lista.map((h) =>
          aplicarSelect(h as unknown as Record<string, unknown>, args?.select)
        );
      },
      async findUnique(args: { where: { id: string }; select?: Record<string, boolean> }) {
        const achado = state.horarios.find((h) => h.id === args.where.id);
        if (!achado) return null;
        return aplicarSelect(achado as unknown as Record<string, unknown>, args.select);
      },
      async create(args: { data: Partial<HorarioRecord> }) {
        const agora = proximaData();
        const novo: HorarioRecord = {
          id: args.data.id ?? randomUUID(),
          tipo: args.data.tipo ?? 'MISSA',
          diaSemana: args.data.diaSemana ?? 0,
          horaInicio: args.data.horaInicio ?? '08:00',
          horaFim: args.data.horaFim ?? null,
          local: args.data.local ?? null,
          observacao: args.data.observacao ?? null,
          ativo: args.data.ativo ?? true,
          criadoEm: args.data.criadoEm ?? agora,
          atualizadoEm: args.data.atualizadoEm ?? agora,
        };
        state.horarios.push(novo);
        return { ...novo };
      },
      async update(args: { where: { id: string }; data: Partial<HorarioRecord> }) {
        const idx = state.horarios.findIndex((h) => h.id === args.where.id);
        if (idx === -1) throw erroPrismaP2025();
        const atual = state.horarios[idx]!;
        const patch: Partial<HorarioRecord> = {};
        for (const [k, v] of Object.entries(args.data)) {
          if (v !== undefined) {
            (patch as Record<string, unknown>)[k] = v;
          }
        }
        const atualizado: HorarioRecord = {
          ...atual,
          ...patch,
          atualizadoEm: proximaData(),
        };
        state.horarios[idx] = atualizado;
        return { ...atualizado };
      },
      async delete(args: { where: { id: string } }) {
        const idx = state.horarios.findIndex((h) => h.id === args.where.id);
        if (idx === -1) throw erroPrismaP2025();
        const [removido] = state.horarios.splice(idx, 1);
        return { ...removido };
      },
      async deleteMany(args?: { where?: WhereObject }) {
        const antes = state.horarios.length;
        state.horarios = state.horarios.filter(
          (h) => !correspondeWhere(h as unknown as Record<string, unknown>, args?.where)
        );
        return { count: antes - state.horarios.length };
      },
    },

    evento: {
      async findMany(args?: {
        where?: WhereObject;
        select?: Record<string, boolean>;
        orderBy?: OrderByEntry | OrderByEntry[];
      }) {
        let lista = state.eventos.filter((e) =>
          correspondeWhere(e as unknown as Record<string, unknown>, args?.where)
        );
        lista = ordenarRegistros(
          lista as unknown as Array<Record<string, unknown>>,
          args?.orderBy
        ) as unknown as EventoRecord[];
        return lista.map((e) =>
          aplicarSelect(e as unknown as Record<string, unknown>, args?.select)
        );
      },
      async findUnique(args: {
        where: { id?: string; slug?: string };
        select?: Record<string, boolean>;
      }) {
        const achado = state.eventos.find(
          (e) =>
            (args.where.id !== undefined && e.id === args.where.id) ||
            (args.where.slug !== undefined && e.slug === args.where.slug)
        );
        if (!achado) return null;
        return aplicarSelect(achado as unknown as Record<string, unknown>, args.select);
      },
      async findFirst(args: {
        where?: WhereObject;
        include?: { artigos?: { where?: WhereObject; select?: Record<string, boolean>; orderBy?: OrderByEntry } };
      }) {
        const achado = state.eventos.find((e) =>
          correspondeWhere(e as unknown as Record<string, unknown>, args?.where)
        );
        if (!achado) return null;
        if (args.include?.artigos) {
          const { where, select, orderBy } = args.include.artigos;
          let vinculados = state.artigos.filter(
            (a) =>
              a.eventoId === achado.id &&
              correspondeWhere(a as unknown as Record<string, unknown>, where)
          );
          vinculados = ordenarRegistros(
            vinculados as unknown as Array<Record<string, unknown>>,
            orderBy
          ) as unknown as ArtigoRecord[];
          return {
            ...achado,
            artigos: vinculados.map((a) =>
              aplicarSelect(a as unknown as Record<string, unknown>, select)
            ),
          };
        }
        return { ...achado };
      },
      async create(args: { data: Partial<EventoRecord> }) {
        const agora = proximaData();
        const novo: EventoRecord = {
          id: args.data.id ?? randomUUID(),
          titulo: args.data.titulo ?? '',
          slug: args.data.slug ?? '',
          descricao: args.data.descricao ?? '',
          inicio: args.data.inicio ?? agora,
          fim: args.data.fim ?? null,
          local: args.data.local ?? null,
          imagemCapa: args.data.imagemCapa ?? null,
          publicado: args.data.publicado ?? false,
          criadoEm: args.data.criadoEm ?? agora,
          atualizadoEm: args.data.atualizadoEm ?? agora,
        };
        state.eventos.push(novo);
        return { ...novo };
      },
      async update(args: { where: { id: string }; data: Partial<EventoRecord> }) {
        const idx = state.eventos.findIndex((e) => e.id === args.where.id);
        if (idx === -1) throw erroPrismaP2025();
        const atual = state.eventos[idx]!;
        const patch: Partial<EventoRecord> = {};
        for (const [k, v] of Object.entries(args.data)) {
          if (v !== undefined) {
            (patch as Record<string, unknown>)[k] = v;
          }
        }
        const atualizado: EventoRecord = {
          ...atual,
          ...patch,
          atualizadoEm: proximaData(),
        };
        state.eventos[idx] = atualizado;
        return { ...atualizado };
      },
      async delete(args: { where: { id: string } }) {
        const idx = state.eventos.findIndex((e) => e.id === args.where.id);
        if (idx === -1) throw erroPrismaP2025();
        const [removido] = state.eventos.splice(idx, 1);
        return { ...removido };
      },
    },

    async $transaction<T>(operacao: ((tx: typeof mockPrisma) => Promise<T>) | Promise<T>[]) {
      if (typeof operacao === 'function') {
        return operacao(mockPrisma);
      }
      return Promise.all(operacao);
    },
  };

  const mockSupabase = {
    storage: {
      from(bucket: string) {
        return {
          async remove(paths: string[]) {
            state.storageRemovidos.push({ bucket, paths });
            if (state.storageLancarErro) {
              throw state.storageLancarErro;
            }
            if (state.storageErro) {
              return { data: null, error: state.storageErro };
            }
            return { data: paths, error: null };
          },
        };
      },
    },
  };

  (globalThis as Record<string, unknown>).prisma = mockPrisma;
  (globalThis as Record<string, unknown>).supabaseAdmin = mockSupabase;

  return state;
}
