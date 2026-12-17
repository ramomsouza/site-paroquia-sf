import { API_URL } from './client';
import type {
  AtualizarPadreInput,
  CriarPadreInput,
  PadreAdmin,
  PadrePublico,
} from '../types/padre';

// ---------- Rota pública ----------

export async function listarPadres(): Promise<PadrePublico[]> {
  const res = await fetch(`${API_URL}/padres`);

  if (!res.ok) {
    const corpo = await res.json().catch(() => null);
    throw new Error(corpo?.erro ?? 'Não foi possível carregar os padres.');
  }

  return res.json();
}

// ---------- Rotas protegidas (admin) ----------

export async function listarTodosPadresAdmin(token: string): Promise<PadreAdmin[]> {
  const res = await fetch(`${API_URL}/padres/admin/todos`, {
    headers: { Authorization: `Bearer ${token}` },
  });

  if (res.status === 401) throw new Error('Não autorizado');
  if (res.status === 404) {
    throw new Error(
      'As rotas de padres ainda não foram publicadas na API em produção (faça o deploy da pasta backend e aplique a migration no Supabase).'
    );
  }
  if (!res.ok) throw new Error('Não foi possível carregar os padres.');

  return res.json();
}

export async function criarPadre(
  dados: CriarPadreInput,
  token: string
): Promise<PadreAdmin> {
  const res = await fetch(`${API_URL}/padres`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(dados),
  });

  if (res.status === 401) throw new Error('Não autorizado');
  if (res.status === 404) {
    throw new Error(
      'As rotas de padres ainda não foram publicadas na API em produção (faça o deploy da pasta backend e aplique a migration no Supabase).'
    );
  }
  if (!res.ok) {
    const corpo = await res.json().catch(() => null);
    throw new Error(corpo?.erro ?? 'Não foi possível salvar o padre.');
  }

  return res.json();
}

export async function criarPadresEmLote(
  padres: CriarPadreInput[],
  token: string
): Promise<PadreAdmin[]> {
  const res = await fetch(`${API_URL}/padres/lote`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ padres }),
  });

  if (res.status === 401) throw new Error('Não autorizado');
  if (res.status === 404) {
    throw new Error(
      'As rotas de padres ainda não foram publicadas na API em produção (faça o deploy da pasta backend e aplique a migration no Supabase).'
    );
  }
  if (!res.ok) {
    const corpo = await res.json().catch(() => null);
    throw new Error(corpo?.erro ?? 'Não foi possível importar os padres.');
  }

  return res.json();
}

export async function atualizarPadre(
  id: string,
  dados: AtualizarPadreInput,
  token: string
): Promise<PadreAdmin> {
  const res = await fetch(`${API_URL}/padres/${id}`, {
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
    throw new Error(corpo?.erro ?? 'Não foi possível atualizar o padre.');
  }

  return res.json();
}

export async function excluirPadre(id: string, token: string): Promise<void> {
  const res = await fetch(`${API_URL}/padres/${id}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${token}` },
  });

  if (res.status === 401) throw new Error('Não autorizado');
  if (!res.ok) {
    const corpo = await res.json().catch(() => null);
    throw new Error(corpo?.erro ?? 'Não foi possível excluir o registro.');
  }
}
