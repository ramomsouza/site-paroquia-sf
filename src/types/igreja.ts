import imgTemp from '../assets/outras/temp.png';
import imgMatrizCapa from '../assets/matriz/foto-matriz.jpg';
import imgMatriz2 from '../assets/matriz/foto-matriz-2.jpg';

import imgSebFachada from '../assets/sao_sebastiao/sao_sebastiao.png';
import imgSebInterior from '../assets/sao_sebastiao/sao_sebastiao_4.jpg';
import imgSebRosto from '../assets/sao_sebastiao/sao_sebastiao-rosto.jpg';

import imgVicCard from '../assets/sao_vicente/sao_vicente_2.png';
import imgVicFachada from '../assets/sao_vicente/sao_vicente_1.png';
import imgVicInterior from '../assets/sao_vicente/sao_vicente_int.png';
import imgVicRosto from '../assets/sao_vicente/sao_vicente_rosto.png';

import imgCristoFachada from '../assets/cristo_rei/fachada-cristo-rei-1.jpg';
import imgCristoExtra from '../assets/cristo_rei/cristo_rei_imagem.png';

import imgAmaroFachada from '../assets/santo_amaro/fachada-st-amaro-2.jpg';
import imgAmaroInterior from '../assets/santo_amaro/santo-amaro-interior.jpeg';
import imgAmaroExtra from '../assets/santo_amaro/santo_amaro_imagem.jpg';

import imgMilagresFachada from '../assets/nsmilagres/igreja-valao-1.jpeg';
import imgMilagresInterior from '../assets/nsmilagres/igreja-valao-2.jpeg';
import imgMilagresExtra from '../assets/nsmilagres/nossa_senhora_dos_milagres.jpg';

import imgFamiliaFachada from '../assets/sagrada_familia/sagrada_familia.png';
import imgFamiliaInterior from '../assets/sagrada_familia/sagrada_familia_1.jpg';
import imgFamiliaExtra from '../assets/sagrada_familia/sagrada_familia_imagem.jpg';

import imgFatimaCard from '../assets/nsfatima/nsfatima-card.jpeg';
import imgFatimaExterior from '../assets/nsfatima/nsfatima-exterior.jpeg';
import imgFatimaInterior from '../assets/nsfatima/nsfatima-interior.jpeg';
import imgFatimaExtra from '../assets/nsfatima/nossa_senhora_de_fatima.jpg';

import imgRitaFachada from '../assets/st_rita/st-rita-fachada.jpeg';
import imgRitaRosto from '../assets/st_rita/sta-rita.jpg';

import imgAparecidaFachada from '../assets/nsaparecida/nsaparecida-fachada.jpeg';
import imgAparecidaExtra from '../assets/nsaparecida/nsaparecida-imagem.jpg';

import imgRosarioFachada from '../assets/rosario/rosario_2.png';
import imgRosarioInterior from '../assets/rosario/rosario_1.png';
import imgRosarioExtra from '../assets/rosario/imagem.jpg';

import imgSantaAnaExtra from '../assets/santa-ana/santa-ana-imagem.jpg';

export interface IgrejaResumoCard {
  id: string;
  nome: string;
  slug: string;
  resumoCard: string;
  imagemCapa: string | null;
  ehMatriz: boolean;
  ordem: number;
}

export interface IgrejaCompleta extends IgrejaResumoCard {
  descricao: string;
  historia: string | null;
  horarioMissa: string | null;
  endereco: string | null;
  distanciaSantuario: string | null;
  mapaEmbedUrl: string | null;
  galeria: string[];
  oracaoFinal: string | null;
}

export interface IgrejaAdmin extends IgrejaCompleta {
  ativo: boolean;
  criadoEm: string;
  atualizadoEm: string;
}

export interface CriarIgrejaInput {
  nome: string;
  slug?: string;
  resumoCard: string;
  descricao: string;
  historia?: string | null;
  horarioMissa?: string | null;
  endereco?: string | null;
  distanciaSantuario?: string | null;
  mapaEmbedUrl?: string | null;
  imagemCapa?: string | null;
  galeria?: string[];
  oracaoFinal?: string | null;
  ehMatriz?: boolean;
  ordem?: number;
  ativo?: boolean;
}

export type AtualizarIgrejaInput = Partial<CriarIgrejaInput>;

// Extrai o src caso o admin cole a tag <iframe src="..."> inteira do Google Maps
export function extrairSrcMapaEmbed(valor: string): string {
  const limpo = valor.trim();
  if (!limpo) return '';
  const match = limpo.match(/src=["']([^"']+)["']/i);
  return (match ? match[1]! : limpo).trim();
}

export function obterUrlPaginaIgreja(slug: string): string {
  if (slug === 'matriz') return '/matriz';
  return `/igrejas/${slug}`;
}

// Dados completos das 12 igrejas/capelas atuais do site (usados como fallback e importação em 1 clique)
export const IGREJAS_REFERENCIA: IgrejaCompleta[] = [
  {
    id: 'ref-matriz',
    nome: 'Igreja Matriz de São Fidélis',
    slug: 'matriz',
    resumoCard: 'Santuário histórico e coração de nossa paróquia.',
    descricao:
      'O Santuário Diocesano de São Fidélis de Sigmaringa não é apenas um templo religioso, mas o marco zero da fundação e do desenvolvimento de todo o município, com mais de dois séculos de fé.',
    historia: null,
    horarioMissa: 'Domingos às 8h e 19h • Terças às 18h',
    endereco: 'Praça Guilherme Tito de Azevedo, s/n - Centro\nSão Fidélis, RJ, 28400-000',
    distanciaSantuario: 'Igreja Matriz / Santuário Diocesano',
    mapaEmbedUrl:
      'https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3708.43804203303!2d-41.74987148889658!3d-21.64681098007901!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0xbdb307db6b488f%3A0xdbbd4bcd1b6dfe63!2zU2FudHXDoXJpbyBkZSBTw6NvIEZpZMOpbGlz!5e0!3m2!1spt-BR!2sbr!4v1774067359339!5m2!1spt-BR!2sbr',
    imagemCapa: imgMatrizCapa,
    galeria: [imgMatrizCapa, imgMatriz2],
    oracaoFinal: '"São Fidélis de Sigmaringa, rogai por nós!"',
    ehMatriz: true,
    ordem: 0,
  },
  {
    id: 'ref-sebastiao',
    nome: 'Capela São Sebastião',
    slug: 'capela-sao-sebastiao',
    resumoCard: 'Comunidade localizada no bairro Ipuca.',
    descricao:
      'A nossa comunidade localizada no bairro Ipuca. Um lugar de fé, devoção e encontro fraterno com Cristo.',
    historia: null,
    horarioMissa: 'Domingos, às 10 horas',
    endereco: 'R. Loureiro, Vila Tião Paulo\nSão Fidélis, RJ, 28400-000',
    distanciaSantuario: 'A 1,8 km do Santuário.',
    mapaEmbedUrl:
      'https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3708.504596720861!2d-41.74143820104571!3d-21.644219886993476!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0xbdb23eacabe4ef%3A0x572e3034356cb7ce!2sCapela%20de%20S%C3%A3o%20Sebasti%C3%A3o!5e0!3m2!1spt-BR!2sbr!4v1774113004089!5m2!1spt-BR!2sbr',
    imagemCapa: imgSebFachada,
    galeria: [imgSebFachada, imgSebInterior, imgSebRosto],
    oracaoFinal:
      '"Glorioso mártir São Sebastião, rogai por nós!"\n"São Fidélis de Sigmaringa, rogai por nós!"',
    ehMatriz: false,
    ordem: 1,
  },
  {
    id: 'ref-vicente',
    nome: 'Capela São Vicente',
    slug: 'capela-sao-vicente',
    resumoCard: 'Comunidade localizada no bairro São Vicente.',
    descricao:
      'Hoje queremos te apresentar a Capela São Vicente de Paulo, uma das capelas do nosso território paroquial, lugar de fé, oração e encontro com Deus.',
    historia: null,
    horarioMissa: 'Sábados, às 19 horas',
    endereco: 'R. Gustavo de Souza, São Vicente\nSão Fidélis, RJ, 28400-000',
    distanciaSantuario: 'A apenas 1,2 km do Santuário.',
    mapaEmbedUrl:
      'https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d924.0372623785851!2d-41.74154423671664!3d-21.653988342052713!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0xbdb3aa020d7b51%3A0x42c10c1d2f926bd!2sCapela%20S%C3%A3o%20Vicente%20de%20Paulo!5e0!3m2!1spt-BR!2sbr!4v1774109674707!5m2!1spt-BR!2sbr',
    imagemCapa: imgVicCard,
    galeria: [imgVicFachada, imgVicInterior, imgVicRosto],
    oracaoFinal:
      '"São Vicente de Paulo, rogai por nós!"\n"São Fidélis de Sigmaringa, rogai por nós!"',
    ehMatriz: false,
    ordem: 2,
  },
  {
    id: 'ref-cristo-rei',
    nome: 'Capela Cristo Rei',
    slug: 'capela-cristo-rei',
    resumoCard: 'Comunidade localizada no bairro Cristo Rei.',
    descricao:
      'Localizada no bairro Cristo Rei, a nossa capela é um espaço de comunhão e adoração, rendendo glórias Àquele que é o Rei do Universo.',
    historia: null,
    horarioMissa: 'Verificar na Agenda Semanal',
    endereco: 'R. Santa Maria, 128-178, Cristo Rei\nSão Fidélis, RJ, 28400-000',
    distanciaSantuario: 'A apenas 2,2 km do Santuário.',
    mapaEmbedUrl:
      'https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d731.8930525299335!2d-41.75582895961469!3d-21.637995233289818!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0xbdb20eb5d06b7b%3A0x3f4fdd6adbda97de!2sCapela%20Cristo%20Rei!5e0!3m2!1spt-BR!2sbr!4v1774266500484!5m2!1spt-BR!2sbr',
    imagemCapa: imgCristoFachada,
    galeria: [imgCristoFachada, imgCristoExtra],
    oracaoFinal: '"Viva Cristo Rei!"\n"São Fidélis de Sigmaringa, rogai por nós!"',
    ehMatriz: false,
    ordem: 3,
  },
  {
    id: 'ref-santo-amaro',
    nome: 'Capela Santo Amaro',
    slug: 'capela-santo-amaro',
    resumoCard: 'Comunidade localizada no bairro Cristo Rei.',
    descricao:
      'Hoje queremos te apresentar a Capela Santo Amaro, mais uma comunidade ativa de nossa paróquia, lugar de fé, oração e encontro com Deus.',
    historia: null,
    horarioMissa: 'Verificar na Agenda Semanal',
    endereco: 'R. Santo Amaro, Cristo Rei\nSão Fidélis, RJ, 28400-000',
    distanciaSantuario: 'A apenas 1,3 km do Santuário.',
    mapaEmbedUrl:
      'https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d930.1879990994216!2d-41.748523220177546!3d-21.640248013608083!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0xbdb2117354b23d%3A0x4fcf955e1c8efd33!2sRJ-194%2C%20372%20-%20Ipuca%2C%20S%C3%A3o%20Fid%C3%A9lis%20-%20RJ%2C%2028400-000!5e0!3m2!1spt-BR!2sbr!4v1774265644525!5m2!1spt-BR!2sbr',
    imagemCapa: imgAmaroFachada,
    galeria: [imgAmaroFachada, imgAmaroInterior, imgAmaroExtra],
    oracaoFinal: '"Santo Amaro, rogai por nós!"\n"São Fidélis de Sigmaringa, rogai por nós!"',
    ehMatriz: false,
    ordem: 4,
  },
  {
    id: 'ref-milagres',
    nome: 'Capela Nossa Senhora dos Milagres',
    slug: 'capela-nossa-senhora-dos-milagres',
    resumoCard: 'Comunidade localizada no distrito de Valão dos Milagres.',
    descricao:
      'Localizada no acolhedor distrito de Valão dos Milagres, nossa capela é um refúgio de paz, onde a comunidade se reúne sob o manto protetor da Virgem Maria.',
    historia: null,
    horarioMissa: 'Sábados, às 17 horas',
    endereco: 'R. José Custódia\nValão dos Milagres - São Fidélis, RJ, 28400-972',
    distanciaSantuario: 'A 26,5 km do Santuário.',
    mapaEmbedUrl:
      'https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d118608.41509682706!2d-42.03780318997974!3d-21.721630071732594!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0xbda73b3c002749%3A0xa5c2db8f4640f28b!2sCapela%20Nossa%20Senhora%20dos%20Milagres!5e0!3m2!1spt-BR!2sbr!4v1774267211913!5m2!1spt-BR!2sbr',
    imagemCapa: imgMilagresFachada,
    galeria: [imgMilagresFachada, imgMilagresInterior, imgMilagresExtra],
    oracaoFinal:
      '"Nossa Senhora dos Milagres, rogai por nós!"\n"São Fidélis de Sigmaringa, rogai por nós!"',
    ehMatriz: false,
    ordem: 5,
  },
  {
    id: 'ref-sagrada-familia',
    nome: 'Capela Sagrada Família',
    slug: 'capela-sagrada-familia',
    resumoCard: 'Comunidade localizada no bairro Nova Divinéia.',
    descricao:
      'Lugar de encontro com Deus, onde vivemos a fé, o amor e a união em comunidade, a exemplo de Jesus, Maria e José.',
    historia: null,
    horarioMissa: 'Quartas-feiras, às 19 horas',
    endereco: 'R. São José, Vila Tião Paulo\nSão Fidélis, RJ, 28400-000',
    distanciaSantuario: 'A 2,0 km do Santuário.',
    mapaEmbedUrl:
      'https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d4675.063525606048!2d-41.74032920560867!3d-21.64132604456624!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0xbdb238c8e3000b%3A0xe0a9de51bc34f980!2sIgreja%20Sagrada%20Fam%C3%ADlia!5e0!3m2!1spt-BR!2sbr!4v1774113543997!5m2!1spt-BR!2sbr',
    imagemCapa: imgFamiliaFachada,
    galeria: [imgFamiliaFachada, imgFamiliaInterior, imgFamiliaExtra],
    oracaoFinal:
      '"Jesus, Maria e José, nossa família vossa é!"\n"São Fidélis de Sigmaringa, rogai por nós!"',
    ehMatriz: false,
    ordem: 6,
  },
  {
    id: 'ref-fatima',
    nome: 'Capela Nossa Senhora de Fátima',
    slug: 'capela-nossa-senhora-de-fatima',
    resumoCard: 'Comunidade localizada em Santa Catarina.',
    descricao:
      'Localizada em Santa Catarina / Coroados, a nossa capela é um pedacinho do céu dedicado à oração, à penitência e ao amor maternal da Virgem de Fátima.',
    historia: null,
    horarioMissa: 'Verificar na Agenda Semanal',
    endereco: 'Santa Catarina\nSão Fidélis, RJ, 28400-000',
    distanciaSantuario: 'A 14,9 km do Santuário.',
    mapaEmbedUrl:
      'https://www.google.com/maps/embed?pb=!1m16!1m10!1m3!1d14841.823614167864!2d-41.70579561147255!3d-21.56812031448157!2m1!1f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0xbc4d8a7f32b75d%3A0x3ece2229c932de33!2sCapela%20Nossa%20Senhora%20de%20F%C3%A1tima%20em%20Santa%20Catarina!5e0!3m2!1spt-BR!2sbr!4v1778704510040!5m2!1spt-BR!2sbr',
    imagemCapa: imgFatimaCard,
    galeria: [imgFatimaExterior, imgFatimaInterior, imgFatimaExtra],
    oracaoFinal:
      '"Nossa Senhora de Fátima, rogai por nós!"\n"São Fidélis de Sigmaringa, rogai por nós!"',
    ehMatriz: false,
    ordem: 7,
  },
  {
    id: 'ref-santa-rita',
    nome: 'Capela Santa Rita de Cássia',
    slug: 'capela-santa-rita-de-cassia',
    resumoCard: 'Comunidade localizada em Grumarim.',
    descricao:
      'Hoje queremos te apresentar a Capela Santa Rita de Cássia, uma das capelas do nosso território paroquial, lugar de fé, oração e encontro com Deus.',
    historia: null,
    horarioMissa: 'Verificar na Agenda Semanal',
    endereco: 'Grumarim\nSão Fidélis, RJ, 28400-000',
    distanciaSantuario: null,
    mapaEmbedUrl: null,
    imagemCapa: imgRitaFachada,
    galeria: [imgRitaFachada, imgRitaRosto],
    oracaoFinal:
      '"Santa Rita de Cássia, rogai por nós!"\n"São Fidélis de Sigmaringa, rogai por nós!"',
    ehMatriz: false,
    ordem: 8,
  },
  {
    id: 'ref-aparecida',
    nome: 'Capela Nossa Senhora Aparecida',
    slug: 'capela-nossa-senhora-aparecida',
    resumoCard: 'Comunidade localizada na Chatuba.',
    descricao:
      'Localizada no bairro Chatuba, a nossa capela é um espaço de comunhão e oração para toda a comunidade.',
    historia: null,
    horarioMissa: 'Verificar na Agenda Semanal',
    endereco: 'Bairro Chatuba\nSão Fidélis, RJ, 28400-000',
    distanciaSantuario: null,
    mapaEmbedUrl: null,
    imagemCapa: imgAparecidaFachada,
    galeria: [imgAparecidaFachada, imgAparecidaExtra],
    oracaoFinal: '"Nossa Senhora Aparecida, rogai por nós!"\n"São Fidélis, rogai por nós!"',
    ehMatriz: false,
    ordem: 9,
  },
  {
    id: 'ref-rosario',
    nome: 'Capela Nossa Senhora do Rosário',
    slug: 'capela-nossa-senhora-do-rosario',
    resumoCard: 'Comunidade localizada no Centro.',
    descricao:
      'Localizada no bairro Centro, a nossa capela é um espaço de comunhão e oração para toda a comunidade.',
    historia: null,
    horarioMissa: 'Verificar na Agenda Semanal',
    endereco: 'R. Dr. Alberto Tôrres, 36, Centro\nSão Fidélis, RJ, 28400-000',
    distanciaSantuario: 'A apenas 240m do Santuário.',
    mapaEmbedUrl:
      'https://www.google.com/maps/embed?pb=!1m14!1m12!1m3!1d231.77972148091047!2d-41.74876208023165!3d-21.64535100960684!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!5e0!3m2!1spt-BR!2sbr!4v1782466343497!5m2!1spt-BR!2sbr',
    imagemCapa: imgRosarioFachada,
    galeria: [imgRosarioFachada, imgRosarioInterior, imgRosarioExtra],
    oracaoFinal:
      '"Nossa Senhora do Rosário, rogai por nós!"\n"São Fidélis de Sigmaringa, rogai por nós!"',
    ehMatriz: false,
    ordem: 10,
  },
  {
    id: 'ref-santa-ana',
    nome: 'Capela Santa Ana',
    slug: 'capela-santa-ana',
    resumoCard: 'Comunidade localizada na Fazenda da Pedra.',
    descricao:
      'Localizada na Fazenda da Pedra, a nossa capela é um espaço de comunhão e oração para toda a comunidade.',
    historia: null,
    horarioMissa: 'Verificar na Agenda Semanal',
    endereco: 'Fazenda da Pedra\nSão Fidélis, RJ, 28400-000',
    distanciaSantuario: null,
    mapaEmbedUrl: null,
    imagemCapa: imgTemp,
    galeria: [imgSantaAnaExtra],
    oracaoFinal: '"Santa Ana, rogai por nós!"\n"São Fidélis, rogai por nós!"',
    ehMatriz: false,
    ordem: 11,
  },
];
