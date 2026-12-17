import imgPadreGilberto from '../assets/outras/pe_gilberto.jpg';

export interface PadrePublico {
  id: string;
  nome: string;
  periodo: string;
  descricao: string;
  citacao: string | null;
  informacaoExtra: string | null;
  foto: string | null;
  parocoAtual: boolean;
  ordem: number;
}

export interface PadreAdmin extends PadrePublico {
  ativo: boolean;
  criadoEm: string;
  atualizadoEm: string;
}

export interface CriarPadreInput {
  nome: string;
  periodo: string;
  descricao: string;
  citacao?: string | null;
  informacaoExtra?: string | null;
  foto?: string | null;
  parocoAtual?: boolean;
  ordem?: number;
  ativo?: boolean;
}

export type AtualizarPadreInput = Partial<CriarPadreInput>;

// Dados iniciais do pároco atual documentados no site (usados como fallback e importação rápida)
export const PADRES_REFERENCIA: PadrePublico[] = [
  {
    id: 'ref-pe-gilberto',
    nome: 'Pe. Gilberto Alvim',
    periodo: 'Pároco Atual',
    descricao:
      'À frente do Santuário de São Fidélis de Sigmaringa, o Padre Gilberto Alvim conduz nossa comunidade com zelo pastoral, dedicação e espírito de serviço. Seu ministério é marcado pelo acolhimento fraterno, pelo cuidado com as famílias e pelo compromisso em fortalecer a fé e a vivência cristã em nossas comunidades.',
    citacao: '"A serviço de Deus e do povo de São Fidélis."',
    informacaoExtra:
      'Atendimento: Procure a secretaria para agendar um horário com o pároco.',
    foto: imgPadreGilberto,
    parocoAtual: true,
    ordem: 0,
  },
];
