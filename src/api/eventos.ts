import { API_URL } from './client';
import type {
  AtualizarEventoInput,
  CriarEventoInput,
  Evento,
  EventoDetalhe,
  FiltrosEventos,
} from '../types/evento';

// ---------- Rotas públicas ----------

export async function listarEventos(filtros: FiltrosEventos = {}): Promise<Evento[]> {
  const params = new URLSearchParams();
  if (filtros.de) params.set('de', filtros.de);
  if (filtros.ate) params.set('ate', filtros.ate);

  const query = params.toString();
  const res = await fetch(`${API_URL}/eventos${query ? `?${query}` : ''}`);

  if (!res.ok) {
    const corpo = await res.json().catch(() => null);
    throw new Error(corpo?.erro ?? 'Não foi possível carregar os eventos.');
  }

  return res.json();
}

export async function buscarEventoPorSlug(slug: string): Promise<EventoDetalhe> {
  const res = await fetch(`${API_URL}/eventos/${encodeURIComponent(slug)}`);

  if (res.status === 404) {
    throw new Error('Evento não encontrado.');
  }

  if (!res.ok) {
    throw new Error('Não foi possível carregar o evento.');
  }

  return res.json();
}

// ---------- Rotas protegidas (admin) ----------

export async function listarTodosEventosAdmin(token: string): Promise<Evento[]> {
  const res = await fetch(`${API_URL}/eventos/admin/todos`, {
    headers: { Authorization: `Bearer ${token}` },
  });

  if (res.status === 401) throw new Error('Não autorizado');
  if (!res.ok) {
    const corpo = await res.json().catch(() => null);
    throw new Error(corpo?.erro ?? 'Não foi possível carregar os eventos.');
  }

  return res.json();
}

export async function criarEvento(dados: CriarEventoInput, token: string): Promise<Evento> {
  const res = await fetch(`${API_URL}/eventos`, {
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
    throw new Error(corpo?.erro ?? 'Não foi possível criar o evento.');
  }

  return res.json();
}

export async function atualizarEvento(
  id: string,
  dados: AtualizarEventoInput,
  token: string
): Promise<Evento> {
  const res = await fetch(`${API_URL}/eventos/${id}`, {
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
    throw new Error(corpo?.erro ?? 'Não foi possível atualizar o evento.');
  }

  return res.json();
}

export async function excluirEvento(id: string, token: string): Promise<void> {
  const res = await fetch(`${API_URL}/eventos/${id}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${token}` },
  });

  if (res.status === 401) throw new Error('Não autorizado');
  if (!res.ok) {
    const corpo = await res.json().catch(() => null);
    throw new Error(corpo?.erro ?? 'Não foi possível excluir o evento.');
  }
}
