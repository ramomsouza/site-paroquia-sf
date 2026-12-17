import { API_URL } from './client';
import { resolverUrlIcsGoogleAgendaClient } from '../utils/googleCalendarParser';
import type {
  AtualizarHorarioInput,
  CriarHorarioInput,
  FiltrosHorarios,
  HorarioAdmin,
  HorariosPorDiaResponse,
  TipoHorario,
} from '../types/horario';

// ---------- Rota pública ----------

export async function listarHorarios(
  filtrosOuTipo?: FiltrosHorarios | TipoHorario
): Promise<HorariosPorDiaResponse> {
  const filtros: FiltrosHorarios =
    typeof filtrosOuTipo === 'string' ? { tipo: filtrosOuTipo } : (filtrosOuTipo ?? {});

  const params = new URLSearchParams();
  if (filtros.tipo) params.set('tipo', filtros.tipo);
  if (filtros.local && filtros.local.trim()) params.set('local', filtros.local.trim());
  if (filtros.diaSemana !== undefined) params.set('diaSemana', String(filtros.diaSemana));
  if (filtros.semanaCompleta !== undefined) {
    params.set('semanaCompleta', String(filtros.semanaCompleta));
  }

  const query = params.toString();
  const res = await fetch(`${API_URL}/horarios${query ? `?${query}` : ''}`);

  if (!res.ok) {
    const corpo = await res.json().catch(() => null);
    throw new Error(corpo?.erro ?? 'Não foi possível carregar os horários.');
  }

  return res.json();
}

// ---------- Rotas protegidas (admin) ----------

export async function listarTodosHorariosAdmin(token: string): Promise<HorarioAdmin[]> {
  const res = await fetch(`${API_URL}/horarios/admin/todos`, {
    headers: { Authorization: `Bearer ${token}` },
  });

  if (res.status === 401) throw new Error('Não autorizado');
  if (res.status === 404) {
    throw new Error(
      'As rotas de horários ainda não foram publicadas na API em produção (faça o deploy da pasta backend e aplique a migration no Supabase).'
    );
  }
  if (!res.ok) throw new Error('Não foi possível carregar os horários.');

  return res.json();
}

export async function criarHorario(
  dados: CriarHorarioInput,
  token: string
): Promise<HorarioAdmin> {
  const res = await fetch(`${API_URL}/horarios`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(dados),
  });

  if (res.status === 401) throw new Error('Não autorizado');
  if (!res.ok) {
    const corpo = await res.json().catch(() => null);
    throw new Error(corpo?.erro ?? 'Não foi possível criar o horário.');
  }

  return res.json();
}

export async function criarHorariosEmLote(
  horarios: CriarHorarioInput[],
  token: string,
  opcoes?: { substituirExistentes?: boolean }
): Promise<HorarioAdmin[]> {
  const res = await fetch(`${API_URL}/horarios/lote`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({
      horarios,
      ...(opcoes?.substituirExistentes ? { substituirExistentes: true } : {}),
    }),
  });

  if (res.status === 401) throw new Error('Não autorizado');
  if (res.status === 404) {
    throw new Error(
      'As rotas de horários ainda não foram publicadas na API em produção (faça o deploy da pasta backend e aplique a migration no Supabase).'
    );
  }
  if (!res.ok) {
    const corpo = await res.json().catch(() => null);
    throw new Error(corpo?.erro ?? 'Não foi possível criar os horários em lote.');
  }

  return res.json();
}

// Busca o conteúdo .ics de uma agenda do Google via Backend (ou via proxy local do Vite em dev)
export async function lerGoogleAgendaIcs(
  fonte: string,
  token: string
): Promise<{ ics: string; calendarId: string }> {
  const { icsUrl, calendarId } = resolverUrlIcsGoogleAgendaClient(fonte);

  try {
    const res = await fetch(`${API_URL}/horarios/google-agenda/ler`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ fonte }),
    });

    if (res.status === 401) throw new Error('Não autorizado');

    if (res.ok) {
      return res.json();
    }

    // Em dev local, caso VITE_API_URL aponte para uma API remota ainda sem essa rota (404),
    // usa o middleware local do Vite para buscar o .ics diretamente do Google.
    if (res.status !== 404 || !import.meta.env.DEV) {
      const corpo = await res.json().catch(() => null);
      throw new Error(corpo?.erro ?? 'Não foi possível ler o Google Agenda.');
    }
  } catch (err) {
    if (err instanceof Error && err.message === 'Não autorizado') throw err;
    if (!import.meta.env.DEV) {
      throw err instanceof Error
        ? err
        : new Error('Não foi possível conectar para ler o Google Agenda.');
    }
  }

  const devRes = await fetch(
    `/__dev/google-calendar-ics?icsUrl=${encodeURIComponent(icsUrl)}`
  );
  if (!devRes.ok) {
    const corpo = await devRes.json().catch(() => null);
    throw new Error(
      corpo?.erro ??
        'Não foi possível acessar o Google Agenda. Verifique se a agenda está pública ou envie o arquivo .ics.'
    );
  }
  const ics = await devRes.text();
  return { ics, calendarId };
}

export async function atualizarHorario(
  id: string,
  dados: AtualizarHorarioInput,
  token: string
): Promise<HorarioAdmin> {
  const res = await fetch(`${API_URL}/horarios/${id}`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(dados),
  });

  if (res.status === 401) throw new Error('Não autorizado');
  if (!res.ok) {
    const corpo = await res.json().catch(() => null);
    throw new Error(corpo?.erro ?? 'Não foi possível atualizar o horário.');
  }

  return res.json();
}

export async function excluirHorario(id: string, token: string): Promise<void> {
  const res = await fetch(`${API_URL}/horarios/${id}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${token}` },
  });

  if (res.status === 401) throw new Error('Não autorizado');
  if (!res.ok) {
    const corpo = await res.json().catch(() => null);
    throw new Error(corpo?.erro ?? 'Não foi possível excluir o horário.');
  }
}
