export type CategoriaArtigo = 'Noticias' | 'Avisos' | 'Liturgia' | 'Pastorais' | 'Eventos';

export interface CategoriaOption {
  valor: CategoriaArtigo;
  rotulo: string;
}

export const CATEGORIAS_PADRAO: CategoriaOption[] = [
  { valor: 'Noticias', rotulo: 'Notícias' },
  { valor: 'Avisos', rotulo: 'Avisos' },
  { valor: 'Liturgia', rotulo: 'Liturgia' },
  { valor: 'Pastorais', rotulo: 'Pastorais' },
  { valor: 'Eventos', rotulo: 'Eventos' },
];

// Versão resumida — usada na listagem pública (GET /api/artigos)
export interface ArtigoResumo {
  id: string;
  titulo: string;
  slug: string;
  resumo: string | null;
  imagemCapa: string | null;
  categoria: string;
  destaque?: boolean;
  dataPublicacao: string; // ISO date string
}

// Artigo completo — usado na página individual (GET /api/artigos/:slug)
export interface Artigo extends ArtigoResumo {
  conteudo: string;
}

// Artigo completo retornado em GET /api/artigos/admin/:id, POST e PUT
export interface ArtigoAdmin {
  id: string;
  titulo: string;
  slug: string;
  resumo: string | null;
  conteudo: string;
  imagemCapa: string | null;
  categoria: string;
  publicado: boolean;
  destaque?: boolean;
  autorId: string | null;
  eventoId?: string | null;
  dataPublicacao: string | null;
  criadoEm: string;
  atualizadoEm: string;
}

// Versão resumida da listagem admin (GET /api/artigos/admin/todos) — sem conteudo
export interface ArtigoAdminResumo {
  id: string;
  titulo: string;
  slug: string;
  resumo: string | null;
  imagemCapa: string | null;
  categoria: string;
  publicado: boolean;
  destaque: boolean;
  dataPublicacao: string | null;
  criadoEm: string;
  atualizadoEm: string;
}

export type FiltroStatusArtigo = 'todos' | 'publicados' | 'rascunhos' | 'destaques';

export interface ResumoArtigosAdmin {
  total: number;
  publicados: number;
  rascunhos: number;
  destaques: number;
}

export interface FiltrosArtigosAdmin {
  pagina?: number;
  porPagina?: number;
  status?: FiltroStatusArtigo;
  categoria?: CategoriaArtigo;
  busca?: string;
}

export interface ListaArtigosAdminResponse {
  artigos: ArtigoAdminResumo[];
  total: number;
  pagina: number;
  porPagina: number;
  resumo: ResumoArtigosAdmin;
}

export interface ListaArtigosResponse {
  artigos: ArtigoResumo[];
  total: number;
  pagina: number;
  porPagina: number;
}

export interface FiltrosArtigos {
  pagina?: number;
  porPagina?: number;
  categoria?: CategoriaArtigo;
  busca?: string;
  destaque?: boolean;
}

// Dados enviados ao criar um artigo (POST /api/artigos, rota de admin)
export interface CriarArtigoInput {
  titulo: string;
  resumo?: string | null;
  conteudo: string;
  imagemCapa?: string | null;
  categoria: CategoriaArtigo;
  publicado: boolean;
  destaque?: boolean;
  eventoId?: string | null;
}

// Dados enviados ao editar um artigo (PUT /api/artigos/:id, rota de admin)
export type AtualizarArtigoInput = Partial<CriarArtigoInput>;
