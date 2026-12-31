import type { CriarHorarioInput, TipoHorario } from '../types/horario';

// ID oficial do Google Agenda da Paróquia Santuário São Fidélis de Sigmaringa
export const GOOGLE_CALENDAR_ID_PAROQUIA =
  'b8f074f443182e65f3c0b738d5bad734b4e847f3e7438f96631e2ab062ce0fd7@group.calendar.google.com';

export interface HorarioExtraidoGoogle extends CriarHorarioInput {
  chaveUnica: string;
  tituloOriginal: string;
  recorrente: boolean;
  frequencia?: 'WEEKLY' | 'MONTHLY' | 'DAILY' | null;
  dataOcorrenciaISO: string; // YYYY-MM-DD na semana consultada
}

export interface ResultadoLeituraGoogleAgenda {
  nomeAgenda: string;
  inicioSemanaISO: string;
  fimSemanaISO: string;
  horarios: HorarioExtraidoGoogle[];
  ignoradosDiaInteiro: number;
}

// ---------- 1. Resolução de Link / ID do Google Agenda ----------

function tentarDecodificarBase64IdClient(valor: string): string | null {
  const limpo = valor.trim();
  if (limpo.includes('@')) return limpo;

  try {
    const decodificado = atob(limpo).trim();
    if (/^[a-zA-Z0-9._+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/.test(decodificado)) {
      return decodificado;
    }
  } catch {
    // Não é base64
  }
  return null;
}

export function resolverUrlIcsGoogleAgendaClient(fonteBruta: string): {
  icsUrl: string;
  calendarId: string;
} {
  const fonte = fonteBruta.trim();

  if (!fonte.startsWith('http://') && !fonte.startsWith('https://')) {
    const idDireto = tentarDecodificarBase64IdClient(fonte);
    if (!idDireto) {
      throw new Error(
        'Informe um link válido do Google Agenda, link iCal (.ics) ou o ID da agenda (ex: ...@group.calendar.google.com).'
      );
    }
    return {
      calendarId: idDireto,
      icsUrl: `https://calendar.google.com/calendar/ical/${encodeURIComponent(idDireto)}/public/basic.ics`,
    };
  }

  let url: URL;
  try {
    url = new URL(fonte);
  } catch {
    throw new Error('URL do Google Agenda inválida.');
  }

  if (url.protocol !== 'https:' || url.hostname !== 'calendar.google.com') {
    throw new Error('A URL deve pertencer a https://calendar.google.com.');
  }

  const matchIcal = url.pathname.match(
    /^\/calendar\/ical\/([^/]+)\/((?:public|private-[a-zA-Z0-9]+))\/(basic|full)\.ics$/
  );
  if (matchIcal) {
    const calendarId = decodeURIComponent(matchIcal[1]!);
    const visibilidade = matchIcal[2]!;
    return {
      calendarId,
      icsUrl: `https://calendar.google.com/calendar/ical/${encodeURIComponent(calendarId)}/${visibilidade}/basic.ics`,
    };
  }

  const parametroId = url.searchParams.get('src') ?? url.searchParams.get('cid');
  if (parametroId) {
    const id = tentarDecodificarBase64IdClient(decodeURIComponent(parametroId));
    if (id) {
      return {
        calendarId: id,
        icsUrl: `https://calendar.google.com/calendar/ical/${encodeURIComponent(id)}/public/basic.ics`,
      };
    }
  }

  throw new Error(
    'Não foi possível identificar o ID da agenda nesse link. Cole o link de compartilhamento, link iCal (.ics) ou o ID da agenda.'
  );
}

// ---------- 2. Helpers de Datas no Fuso America/Sao_Paulo ----------

const formatadorPartesSP = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'America/Sao_Paulo',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  hour12: false,
});

interface DataHoraLocal {
  dataISO: string; // YYYY-MM-DD
  horaHHMM: string; // HH:MM
  diaSemana: number; // 0..6
  diaDoMes: number; // 1..31
  somenteData: boolean;
}

function dataISOParaDiaSemana(dataISO: string): { diaSemana: number; diaDoMes: number } {
  const [ano, mes, dia] = dataISO.split('-').map(Number);
  const d = new Date(Date.UTC(ano!, mes! - 1, dia!, 12, 0, 0));
  return { diaSemana: d.getUTCDay(), diaDoMes: dia! };
}

export function obterDomingoDaSemanaISO(referencia = new Date()): string {
  // Calcula a data atual em America/Sao_Paulo para alinhar com parseDataHoraIcs
  const partes = formatadorPartesSP.formatToParts(referencia);
  const mapa = Object.fromEntries(partes.map((p) => [p.type, p.value]));
  const hojeISO = `${mapa.year}-${mapa.month}-${mapa.day}`;
  const { diaSemana } = dataISOParaDiaSemana(hojeISO);
  return somarDiasISO(hojeISO, -diaSemana);
}

export function somarDiasISO(dataISO: string, dias: number): string {
  const [ano, mes, dia] = dataISO.split('-').map(Number);
  const dt = new Date(Date.UTC(ano!, mes! - 1, dia! + dias, 12, 0, 0));
  const y = dt.getUTCFullYear();
  const m = String(dt.getUTCMonth() + 1).padStart(2, '0');
  const d = String(dt.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function diferencaEmSemanas(domingoA_ISO: string, domingoB_ISO: string): number {
  const [a1, m1, d1] = domingoA_ISO.split('-').map(Number);
  const [a2, m2, d2] = domingoB_ISO.split('-').map(Number);
  const t1 = Date.UTC(a1!, m1! - 1, d1!);
  const t2 = Date.UTC(a2!, m2! - 1, d2!);
  return Math.round((t2 - t1) / (7 * 24 * 60 * 60 * 1000));
}

function domingoDaDataISO(dataISO: string): string {
  const { diaSemana } = dataISOParaDiaSemana(dataISO);
  return somarDiasISO(dataISO, -diaSemana);
}

function parseDataHoraIcs(parametros: string, valor: string): DataHoraLocal | null {
  const limpo = valor.trim();

  // Evento de dia inteiro: VALUE=DATE ou formato YYYYMMDD (8 dígitos)
  if (parametros.includes('VALUE=DATE') || /^\d{8}$/.test(limpo)) {
    const m = limpo.match(/^(\d{4})(\d{2})(\d{2})/);
    if (!m) return null;
    const dataISO = `${m[1]}-${m[2]}-${m[3]}`;
    const { diaSemana, diaDoMes } = dataISOParaDiaSemana(dataISO);
    return { dataISO, horaHHMM: '00:00', diaSemana, diaDoMes, somenteData: true };
  }

  const match = limpo.match(/^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})(Z)?$/);
  if (!match) return null;

  const [, ano, mes, dia, hora, min, seg, ehUtc] = match;

  if (ehUtc === 'Z') {
    const instante = new Date(
      Date.UTC(
        Number(ano),
        Number(mes) - 1,
        Number(dia),
        Number(hora),
        Number(min),
        Number(seg)
      )
    );
    const partes = Object.fromEntries(
      formatadorPartesSP.formatToParts(instante).map((p) => [p.type, p.value])
    );
    const h = partes.hour === '24' ? '00' : partes.hour!;
    const dataISO = `${partes.year}-${partes.month}-${partes.day}`;
    const { diaSemana, diaDoMes } = dataISOParaDiaSemana(dataISO);
    return {
      dataISO,
      horaHHMM: `${h}:${partes.minute}`,
      diaSemana,
      diaDoMes,
      somenteData: false,
    };
  }

  // Já está no horário local (ex: TZID=America/Sao_Paulo)
  const dataISO = `${ano}-${mes}-${dia}`;
  const { diaSemana, diaDoMes } = dataISOParaDiaSemana(dataISO);
  return {
    dataISO,
    horaHHMM: `${hora}:${min}`,
    diaSemana,
    diaDoMes,
    somenteData: false,
  };
}

// ---------- 3. Classificação Inteligente (Tipo, Comunidade e Observação) ----------

function removerAcentos(s: string): string {
  return s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
}

function classificarTipo(resumo: string, descricao: string): TipoHorario {
  const texto = removerAcentos(`${resumo} ${descricao}`);
  if (texto.includes('confiss') || texto.includes('reconciliac')) return 'CONFISSAO';
  if (
    texto.includes('adorac') ||
    texto.includes('santissimo') ||
    texto.includes('hora santa')
  ) {
    return 'ADORACAO';
  }
  if (texto.includes('secretaria') || texto.includes('expediente')) return 'SECRETARIA';
  if (texto.includes('missa') || texto.includes('eucaristia')) return 'MISSA';
  return 'OUTRO';
}

const REGRAS_COMUNIDADES: Array<{ padroes: string[]; nomePadrao: string }> = [
  {
    padroes: ['sao sebastiao', 'ipuca'],
    nomePadrao: 'Capela São Sebastião',
  },
  {
    padroes: ['sao vicente'],
    nomePadrao: 'Capela São Vicente',
  },
  {
    padroes: ['cristo rei'],
    nomePadrao: 'Capela Cristo Rei',
  },
  {
    padroes: ['santo amaro', 'st amaro', 'st. amaro'],
    nomePadrao: 'Capela Santo Amaro',
  },
  {
    padroes: ['milagres', 'valao'],
    nomePadrao: 'Capela Nossa Senhora dos Milagres',
  },
  {
    padroes: ['sagrada familia', 'nova divineia'],
    nomePadrao: 'Capela Sagrada Família',
  },
  {
    padroes: ['fatima', 'santa catarina'],
    nomePadrao: 'Capela Nossa Senhora de Fátima',
  },
  {
    padroes: ['santa rita', 'grumarim'],
    nomePadrao: 'Capela Santa Rita de Cássia',
  },
  {
    padroes: ['aparecida', 'chatuba'],
    nomePadrao: 'Capela Nossa Senhora Aparecida',
  },
  {
    padroes: ['rosario'],
    nomePadrao: 'Capela Nossa Senhora do Rosário',
  },
  {
    padroes: ['santa ana', 'santana', 'fazenda da pedra'],
    nomePadrao: 'Capela Santa Ana',
  },
  {
    padroes: ['sao jose', 'ernesto machado'],
    nomePadrao: 'Capela São José',
  },
  {
    padroes: ['secretaria paroquial'],
    nomePadrao: 'Secretaria Paroquial',
  },
  {
    padroes: ['matriz', 'santuario de sao fidelis', 'santuario sao fidelis'],
    nomePadrao: 'Matriz São Fidélis',
  },
];

function identificarLocalLimpo(resumo: string, locationBruto: string): string | null {
  // Prioriza o título do evento (pois às vezes o Google Maps em LOCATION coloca bairro errado)
  const resumoNorm = removerAcentos(resumo);
  for (const regra of REGRAS_COMUNIDADES) {
    if (regra.padroes.some((p) => resumoNorm.includes(p))) {
      return regra.nomePadrao;
    }
  }

  const locationNorm = removerAcentos(locationBruto);
  for (const regra of REGRAS_COMUNIDADES) {
    if (regra.padroes.some((p) => locationNorm.includes(p))) {
      return regra.nomePadrao;
    }
  }

  if (locationBruto.trim()) {
    // Pega apenas o nome do local antes do endereço completo com rua/CEP
    const primeiraParte = locationBruto.split(',')[0]?.trim() ?? '';
    if (primeiraParte) return primeiraParte.slice(0, 150);
  }

  return null;
}

function extrairObservacaoUtil(
  resumo: string,
  tipo: TipoHorario,
  descricao: string
): string | null {
  const limpo = resumo.trim();

  // Remove sufixo "- Nome da Capela / Igreja Matriz" para ver se sobra algo relevante
  const partePrincipal = limpo.split(/\s*[-–—]\s*/)[0]?.trim() ?? limpo;
  const norm = removerAcentos(partePrincipal);

  const titulosPadraoSimples = new Set([
    'santa missa',
    'missa',
    'atendimento a confissao',
    'confissao',
    'confissoes',
    'adoracao',
    'adoracao ao santissimo',
    'secretaria',
    'atendimento da secretaria',
  ]);

  if (!titulosPadraoSimples.has(norm) && partePrincipal.length > 0) {
    // Para tipo OUTRO ou celebrações especiais (ex: "Mutirão de Confissão", "Benção com as Relíquias")
    return partePrincipal.slice(0, 300);
  }

  if (tipo === 'OUTRO' && limpo) {
    return limpo.slice(0, 300);
  }

  if (descricao.trim()) {
    return descricao.trim().slice(0, 300);
  }

  return null;
}

// ---------- 4. Parser Principal de VCALENDAR (.ics) ----------

function desescaparTextoIcs(valor: string): string {
  return valor
    .replace(/\\n/gi, ' ')
    .replace(/\\,/g, ',')
    .replace(/\\;/g, ';')
    .replace(/\\\\/g, '\\')
    .replace(/\s+/g, ' ')
    .trim();
}

const MAPA_BYDAY: Record<string, number> = {
  SU: 0,
  MO: 1,
  TU: 2,
  WE: 3,
  TH: 4,
  FR: 5,
  SA: 6,
};

interface EventoIcsBruto {
  uid: string;
  summary: string;
  description: string;
  location: string;
  status: string;
  dtStart: DataHoraLocal;
  dtEnd: DataHoraLocal | null;
  rrule: Record<string, string> | null;
  exdatesISO: Set<string>;
  recurrenceIdISO: string | null;
}

export function extrairHorariosDaSemanaDoIcs(
  conteudoIcs: string,
  domingoSemanaISO = obterDomingoDaSemanaISO()
): ResultadoLeituraGoogleAgenda {
  // Unfolding RFC 5545
  const desdobrado = conteudoIcs.replace(/\r?\n[ \t]/g, '');
  const linhas = desdobrado.split(/\r?\n/);

  let nomeAgenda = 'Google Agenda';
  let dentroDeEvento = false;
  let linhasEvento: string[] = [];

  const eventos: EventoIcsBruto[] = [];
  let ignoradosDiaInteiro = 0;

  for (const linha of linhas) {
    if (!dentroDeEvento && linha.startsWith('X-WR-CALNAME:')) {
      nomeAgenda = desescaparTextoIcs(linha.slice('X-WR-CALNAME:'.length)) || nomeAgenda;
    }

    if (linha === 'BEGIN:VEVENT') {
      dentroDeEvento = true;
      linhasEvento = [];
      continue;
    }

    if (linha === 'END:VEVENT') {
      dentroDeEvento = false;
      const ev = processarBlocoEvento(linhasEvento);
      if (ev === 'DIA_INTEIRO') {
        ignoradosDiaInteiro += 1;
      } else if (ev) {
        eventos.push(ev);
      }
      continue;
    }

    if (dentroDeEvento) {
      linhasEvento.push(linha);
    }
  }

  // Mapeia exceções RECURRENCE-ID (uid|YYYY-MM-DD) para não duplicar ocorrências remarcadas
  const ocorrenciasSubstituidas = new Set<string>();
  for (const ev of eventos) {
    if (ev.recurrenceIdISO) {
      ocorrenciasSubstituidas.add(`${ev.uid}|${ev.recurrenceIdISO}`);
    }
  }

  const diasDaSemanaISO = Array.from({ length: 7 }, (_, i) =>
    somarDiasISO(domingoSemanaISO, i)
  );
  const fimSemanaISO = diasDaSemanaISO[6]!;

  const mapaUnicos = new Map<string, HorarioExtraidoGoogle>();

  for (const ev of eventos) {
    if (ev.status === 'CANCELLED') continue;

    // Calcula horaFim (só mantém se for no mesmo dia e maior que horaInicio)
    const horaInicio = ev.dtStart.horaHHMM;
    const horaFim =
      ev.dtEnd &&
      !ev.dtEnd.somenteData &&
      ev.dtEnd.dataISO === ev.dtStart.dataISO &&
      ev.dtEnd.horaHHMM > horaInicio
        ? ev.dtEnd.horaHHMM
        : null;

    const tipo = classificarTipo(ev.summary, ev.description);
    const local = identificarLocalLimpo(ev.summary, ev.location);
    const observacao = extrairObservacaoUtil(ev.summary, tipo, ev.description);

    const registrarOcorrencia = (
      diaSemana: number,
      dataOcorrenciaISO: string,
      recorrente: boolean,
      frequencia: 'WEEKLY' | 'MONTHLY' | 'DAILY' | null = null
    ) => {
      const chaveUnica = `${diaSemana}|${horaInicio}|${horaFim ?? ''}|${tipo}|${local ?? ''}|${observacao ?? ''}`;
      if (mapaUnicos.has(chaveUnica)) return;

      mapaUnicos.set(chaveUnica, {
        chaveUnica,
        tipo,
        diaSemana,
        horaInicio,
        horaFim,
        local,
        observacao,
        ativo: true,
        tituloOriginal: ev.summary || '(Sem título)',
        recorrente,
        frequencia,
        dataOcorrenciaISO,
      });
    };

    if (!ev.rrule) {
      // Evento avulso: entra se cair dentro da semana selecionada
      if (
        ev.dtStart.dataISO >= domingoSemanaISO &&
        ev.dtStart.dataISO <= fimSemanaISO
      ) {
        registrarOcorrencia(ev.dtStart.diaSemana, ev.dtStart.dataISO, false, null);
      }
      continue;
    }

    // Evento recorrente (RRULE)
    const freq = ev.rrule.FREQ;
    const intervalo = Math.max(1, Number(ev.rrule.INTERVAL ?? '1') || 1);
    const countMaximo = ev.rrule.COUNT ? Math.max(1, Number(ev.rrule.COUNT) || 0) : null;

    let untilDataISO: string | null = null;
    if (ev.rrule.UNTIL) {
      const parsedUntil = parseDataHoraIcs('', ev.rrule.UNTIL);
      if (parsedUntil) untilDataISO = parsedUntil.dataISO;
    }

    for (let diaIdx = 0; diaIdx < 7; diaIdx++) {
      const dataAlvoISO = diasDaSemanaISO[diaIdx]!;

      if (dataAlvoISO < ev.dtStart.dataISO) continue;
      if (untilDataISO && dataAlvoISO > untilDataISO) continue;
      if (ev.exdatesISO.has(dataAlvoISO)) continue;
      if (ocorrenciasSubstituidas.has(`${ev.uid}|${dataAlvoISO}`)) continue;

      if (freq === 'WEEKLY') {
        const diasPermitidos = ev.rrule.BYDAY
          ? ev.rrule.BYDAY.split(',')
              .map((sigla) => MAPA_BYDAY[sigla.trim().slice(-2)])
              .filter((n): n is number => n !== undefined)
          : [ev.dtStart.diaSemana];

        if (!diasPermitidos.includes(diaIdx)) continue;

        const domInicio = domingoDaDataISO(ev.dtStart.dataISO);
        const diffSem = diferencaEmSemanas(domInicio, domingoSemanaISO);
        if (diffSem < 0 || diffSem % intervalo !== 0) continue;

        if (countMaximo !== null) {
          const blocosPassados = Math.floor(diffSem / intervalo);
          const ocorrenciaEstimada = blocosPassados * diasPermitidos.length + 1;
          if (ocorrenciaEstimada > countMaximo) continue;
        }

        registrarOcorrencia(diaIdx, dataAlvoISO, true, 'WEEKLY');
      } else if (freq === 'MONTHLY') {
        const anoInicio = Number(ev.dtStart.dataISO.slice(0, 4));
        const mesInicio = Number(ev.dtStart.dataISO.slice(5, 7));
        const anoAlvo = Number(dataAlvoISO.slice(0, 4));
        const mesAlvo = Number(dataAlvoISO.slice(5, 7));
        const diffMeses = (anoAlvo - anoInicio) * 12 + (mesAlvo - mesInicio);
        if (diffMeses < 0 || diffMeses % intervalo !== 0) continue;

        if (countMaximo !== null && Math.floor(diffMeses / intervalo) + 1 > countMaximo) {
          continue;
        }

        const diaMesAlvo = Number(dataAlvoISO.slice(8, 10));

        if (ev.rrule.BYDAY) {
          // Suporta BYDAY ordinal mensal (ex.: 1FR = 1ª sexta-feira do mês, -1SU = último domingo)
          const ultimoDiaMes = new Date(Date.UTC(anoAlvo, mesAlvo, 0)).getUTCDate();
          const ocorrenciaDoInicio = Math.floor((diaMesAlvo - 1) / 7) + 1;
          const ocorrenciaDoFim = -Math.floor((ultimoDiaMes - diaMesAlvo) / 7) - 1;

          const bateByDay = ev.rrule.BYDAY.split(',').some((token) => {
            const match = token.trim().match(/^(-?\d+)?([A-Z]{2})$/);
            if (!match) return false;
            const ord = match[1] ? Number(match[1]) : null;
            const diaBy = MAPA_BYDAY[match[2]!];
            if (diaBy !== diaIdx) return false;
            if (ord === null) return true;
            return ord > 0 ? ocorrenciaDoInicio === ord : ocorrenciaDoFim === ord;
          });

          if (bateByDay) {
            registrarOcorrencia(diaIdx, dataAlvoISO, true, 'MONTHLY');
          }
        } else {
          const diasMesPermitidos = ev.rrule.BYMONTHDAY
            ? ev.rrule.BYMONTHDAY.split(',').map((n) => Number(n.trim()))
            : [ev.dtStart.diaDoMes];

          if (diasMesPermitidos.includes(diaMesAlvo)) {
            registrarOcorrencia(diaIdx, dataAlvoISO, true, 'MONTHLY');
          }
        }
      } else if (freq === 'DAILY') {
        const diffDias = Math.round(
          (new Date(`${dataAlvoISO}T12:00:00Z`).getTime() -
            new Date(`${ev.dtStart.dataISO}T12:00:00Z`).getTime()) /
            (24 * 60 * 60 * 1000)
        );
        if (diffDias < 0 || diffDias % intervalo !== 0) continue;
        if (countMaximo !== null && Math.floor(diffDias / intervalo) + 1 > countMaximo) {
          continue;
        }
        registrarOcorrencia(diaIdx, dataAlvoISO, true, 'DAILY');
      }
    }
  }

  const horariosOrdenados = Array.from(mapaUnicos.values()).sort((a, b) => {
    if (a.diaSemana !== b.diaSemana) return a.diaSemana - b.diaSemana;
    return a.horaInicio.localeCompare(b.horaInicio);
  });

  return {
    nomeAgenda,
    inicioSemanaISO: domingoSemanaISO,
    fimSemanaISO,
    horarios: horariosOrdenados,
    ignoradosDiaInteiro,
  };
}

function processarBlocoEvento(
  linhas: string[]
): EventoIcsBruto | 'DIA_INTEIRO' | null {
  let uid = '';
  let summary = '';
  let description = '';
  let location = '';
  let status = 'CONFIRMED';
  let dtStart: DataHoraLocal | null = null;
  let dtEnd: DataHoraLocal | null = null;
  let rrule: Record<string, string> | null = null;
  let recurrenceIdISO: string | null = null;
  const exdatesISO = new Set<string>();

  for (const linha of linhas) {
    const idxDoisPontos = linha.indexOf(':');
    if (idxDoisPontos === -1) continue;

    const chaveCompleta = linha.slice(0, idxDoisPontos);
    const valor = linha.slice(idxDoisPontos + 1);
    const idxPontoVirgula = chaveCompleta.indexOf(';');
    const nomeProp =
      idxPontoVirgula === -1
        ? chaveCompleta
        : chaveCompleta.slice(0, idxPontoVirgula);
    const params =
      idxPontoVirgula === -1 ? '' : chaveCompleta.slice(idxPontoVirgula + 1);

    switch (nomeProp) {
      case 'UID':
        uid = valor.trim();
        break;
      case 'SUMMARY':
        summary = desescaparTextoIcs(valor);
        break;
      case 'DESCRIPTION':
        description = desescaparTextoIcs(valor);
        break;
      case 'LOCATION':
        location = desescaparTextoIcs(valor);
        break;
      case 'STATUS':
        status = valor.trim().toUpperCase();
        break;
      case 'DTSTART':
        dtStart = parseDataHoraIcs(params, valor);
        break;
      case 'DTEND':
        dtEnd = parseDataHoraIcs(params, valor);
        break;
      case 'RECURRENCE-ID': {
        const parsed = parseDataHoraIcs(params, valor);
        if (parsed) recurrenceIdISO = parsed.dataISO;
        break;
      }
      case 'EXDATE': {
        for (const item of valor.split(',')) {
          const parsed = parseDataHoraIcs(params, item);
          if (parsed) exdatesISO.add(parsed.dataISO);
        }
        break;
      }
      case 'RRULE': {
        const mapa: Record<string, string> = {};
        for (const par of valor.split(';')) {
          const [k, v] = par.split('=');
          if (k && v) mapa[k.trim().toUpperCase()] = v.trim();
        }
        rrule = mapa;
        break;
      }
    }
  }

  if (!dtStart) return null;
  if (dtStart.somenteData) return 'DIA_INTEIRO';

  return {
    uid,
    summary,
    description,
    location,
    status,
    dtStart,
    dtEnd,
    rrule,
    exdatesISO,
    recurrenceIdISO,
  };
}
