// Converte qualquer link de compartilhamento, link de embed (iframe), link iCal (.ics)
// ou ID de agenda do Google Calendar em uma URL segura do feed iCal (.ics).
// Aceita APENAS URLs finais de https://calendar.google.com/calendar/ical/... (anti-SSRF).

const REGEX_CALENDAR_ID = /^[a-zA-Z0-9._+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;

function decodificarUriSeguro(valor: string): string | null {
  try {
    return decodeURIComponent(valor);
  } catch {
    return null;
  }
}

function tentarDecodificarIdAgenda(valor: string): string | null {
  const limpo = valor.trim();
  if (REGEX_CALENDAR_ID.test(limpo)) {
    return limpo;
  }

  try {
    const decodificado = Buffer.from(limpo, 'base64').toString('utf8').trim();
    if (REGEX_CALENDAR_ID.test(decodificado)) {
      return decodificado;
    }
  } catch {
    // Não era base64 válido
  }
  return null;
}

export function resolverUrlIcsGoogleAgenda(fonteBruta: string): {
  icsUrl: string;
  calendarId: string;
} {
  const fonte = fonteBruta.trim();

  // 1. Se o admin colou diretamente o ID da agenda (ex: xxx@group.calendar.google.com)
  // ou o ID em Base64 puro
  if (!fonte.startsWith('http://') && !fonte.startsWith('https://')) {
    const idDireto = tentarDecodificarIdAgenda(fonte);
    if (!idDireto) {
      throw new Error(
        'Link ou ID do Google Agenda inválido. Cole o link de compartilhamento, link público iCal (.ics) ou o ID da agenda (ex: ...@group.calendar.google.com).'
      );
    }
    return {
      calendarId: idDireto,
      icsUrl: `https://calendar.google.com/calendar/ical/${encodeURIComponent(idDireto)}/public/basic.ics`,
    };
  }

  // 2. Se colou uma URL
  let url: URL;
  try {
    url = new URL(fonte);
  } catch {
    throw new Error('URL do Google Agenda inválida.');
  }

  if (url.protocol !== 'https:' || url.hostname !== 'calendar.google.com') {
    throw new Error('A URL precisa ser do domínio oficial https://calendar.google.com.');
  }

  // 2a. Já é um link iCal (.ics): /calendar/ical/<calendarId>/<visibilidade>/(basic|full).ics
  const matchIcal = url.pathname.match(
    /^\/calendar\/ical\/([^/]+)\/((?:public|private-[a-zA-Z0-9-]+))\/(basic|full)\.ics$/
  );
  if (matchIcal) {
    const calendarIdDecodificado = decodificarUriSeguro(matchIcal[1]!);
    if (!calendarIdDecodificado || !REGEX_CALENDAR_ID.test(calendarIdDecodificado)) {
      throw new Error('ID da agenda inválido no link iCal.');
    }
    const visibilidade = matchIcal[2]!;
    const tipoFeed = matchIcal[3]!;
    return {
      calendarId: calendarIdDecodificado,
      icsUrl: `https://calendar.google.com/calendar/ical/${encodeURIComponent(calendarIdDecodificado)}/${visibilidade}/${tipoFeed}.ics`,
    };
  }

  // 2b. Link de embed (iframe): ?src=... ou link de compartilhamento: ?cid=...
  // url.searchParams.get() já faz percent-decode uma vez pela spec WHATWG
  const parametroId = url.searchParams.get('src') ?? url.searchParams.get('cid');
  if (parametroId) {
    const calendarId = tentarDecodificarIdAgenda(parametroId);
    if (calendarId) {
      return {
        calendarId,
        icsUrl: `https://calendar.google.com/calendar/ical/${encodeURIComponent(calendarId)}/public/basic.ics`,
      };
    }
  }

  throw new Error(
    'Não foi possível identificar o ID da agenda nesse link. Use o link de compartilhamento, o endereço público em formato iCal (.ics) ou o ID da agenda.'
  );
}
