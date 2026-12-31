export interface Evento {
  id: string;
  titulo: string;
  slug: string;
  descricao: string;
  inicio: string;
  fim: string | null;
  local: string | null;
  imagemCapa: string | null;
  publicado: boolean;
  criadoEm: string;
  atualizadoEm: string;
}

export interface ArtigoVinculadoEvento {
  id: string;
  titulo: string;
  slug: string;
  resumo: string | null;
  imagemCapa: string | null;
  dataPublicacao: string | null;
}

export interface EventoDetalhe extends Evento {
  artigos: ArtigoVinculadoEvento[];
}

export interface CriarEventoInput {
  titulo: string;
  descricao: string;
  inicio: string;
  fim?: string | null;
  local?: string | null;
  imagemCapa?: string | null;
  publicado?: boolean;
}

export type AtualizarEventoInput = Partial<CriarEventoInput>;

export interface FiltrosEventos {
  de?: string;
  ate?: string;
}
