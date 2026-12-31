import { randomUUID } from 'node:crypto';

export interface AdminRecord {
  id: string;
  nome: string;
  email: string;
  senhaHash: string;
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
  dataPublicacao: Date | null;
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
type OrderByEntry = Record<string, 'asc' | 'desc'>;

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

    const valor = registro[chave];
    if (condicao !== null && typeof condicao === 'object' && !(condicao instanceof Date)) {
      const filtro = condicao as { contains?: string; mode?: string };
      if (filtro.contains !== undefined) {
        if (typeof valor !== 'string') return false;
        const a = filtro.mode === 'insensitive' ? valor.toLowerCase() : valor;
        const b = filtro.mode === 'insensitive' ? filtro.contains.toLowerCase() : filtro.contains;
        if (!a.includes(b)) return false;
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
      const [campo, direcao] = Object.entries(criterio)[0] ?? [];
      if (!campo || !direcao) continue;

      const va = a[campo];
      const vb = b[campo];

      if (va === vb) continue;
      if (va === null || va === undefined) return 1;
      if (vb === null || vb === undefined) return -1;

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
    storageRemovidos: [],
    storageErro: null,
    storageLancarErro: null,
    resetar() {
      this.admins = [];
      this.artigos = [];
      this.horarios = [];
      this.storageRemovidos = [];
      this.storageErro = null;
      this.storageLancarErro = null;
    },
  };

  let sequencia = 0;
  const proximaData = () => new Date(Date.UTC(2026, 11, 1, 12, 0, sequencia++));

  const mockPrisma = {
    admin: {
      async findUnique({ where }: { where: { id?: string; email?: string } }) {
        const achado = state.admins.find(
          (a) =>
            (where.id !== undefined && a.id === where.id) ||
            (where.email !== undefined && a.email === where.email)
        );
        return achado ? { ...achado } : null;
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
