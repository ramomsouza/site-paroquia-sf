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

// Artigo retornado na rota admin (GET /api/artigos/admin/todos) — inclui rascunhos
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
  dataPublicacao: string | null;
  criadoEm: string;
  atualizadoEm: string;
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
  resumo?: string;
  conteudo: string;
  imagemCapa?: string;
  categoria: CategoriaArtigo;
  publicado: boolean;
  destaque?: boolean;
}

// Dados enviados ao editar um artigo (PUT /api/artigos/:id, rota de admin)
export type AtualizarArtigoInput = Partial<CriarArtigoInput>;
