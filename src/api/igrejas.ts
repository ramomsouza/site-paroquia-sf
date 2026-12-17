import { API_URL } from './client';
import type {
  AtualizarIgrejaInput,
  CriarIgrejaInput,
  IgrejaAdmin,
  IgrejaCompleta,
  IgrejaResumoCard,
} from '../types/igreja';

// ---------- Rotas públicas ----------

export async function listarIgrejas(): Promise<IgrejaResumoCard[]> {
  const res = await fetch(`${API_URL}/igrejas`);

  if (!res.ok) {
    const corpo = await res.json().catch(() => null);
    throw new Error(corpo?.erro ?? 'Não foi possível carregar as igrejas.');
  }

  return res.json();
}

export async function buscarIgrejaPorSlug(slug: string): Promise<IgrejaCompleta> {
  const res = await fetch(`${API_URL}/igrejas/${encodeURIComponent(slug)}`);

  if (res.status === 404) {
    throw new Error('Igreja ou capela não encontrada.');
  }
  if (!res.ok) {
    throw new Error('Não foi possível carregar os dados da igreja.');
  }

  return res.json();
}

// ---------- Rotas protegidas (admin) ----------

export async function listarTodasIgrejasAdmin(token: string): Promise<IgrejaAdmin[]> {
  const res = await fetch(`${API_URL}/igrejas/admin/todas`, {
    headers: { Authorization: `Bearer ${token}` },
  });

  if (res.status === 401) throw new Error('Não autorizado');
  if (res.status === 404) {
    throw new Error(
      'As rotas de igrejas ainda não foram publicadas na API em produção (faça o deploy da pasta backend e aplique a migration no Supabase).'
    );
  }
  if (!res.ok) throw new Error('Não foi possível carregar as igrejas.');

  return res.json();
}

export async function criarIgreja(
  dados: CriarIgrejaInput,
  token: string
): Promise<IgrejaAdmin> {
  const res = await fetch(`${API_URL}/igrejas`, {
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
      'As rotas de igrejas ainda não foram publicadas na API em produção (faça o deploy da pasta backend e aplique a migration no Supabase).'
    );
  }
  if (!res.ok) {
    const corpo = await res.json().catch(() => null);
    throw new Error(corpo?.erro ?? 'Não foi possível salvar a igreja.');
  }

  return res.json();
}

export async function criarIgrejasEmLote(
  igrejas: CriarIgrejaInput[],
  token: string
): Promise<IgrejaAdmin[]> {
  const res = await fetch(`${API_URL}/igrejas/lote`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ igrejas }),
  });

  if (res.status === 401) throw new Error('Não autorizado');
  if (res.status === 404) {
    throw new Error(
      'As rotas de igrejas ainda não foram publicadas na API em produção (faça o deploy da pasta backend e aplique a migration no Supabase).'
    );
  }
  if (!res.ok) {
    const corpo = await res.json().catch(() => null);
    throw new Error(corpo?.erro ?? 'Não foi possível importar as igrejas.');
  }

  return res.json();
}

export async function atualizarIgreja(
  id: string,
  dados: AtualizarIgrejaInput,
  token: string
): Promise<IgrejaAdmin> {
  const res = await fetch(`${API_URL}/igrejas/${id}`, {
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
    throw new Error(corpo?.erro ?? 'Não foi possível atualizar a igreja.');
  }

  return res.json();
}

export async function excluirIgreja(id: string, token: string): Promise<void> {
  const res = await fetch(`${API_URL}/igrejas/${id}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${token}` },
  });

  if (res.status === 401) throw new Error('Não autorizado');
  if (!res.ok) {
    const corpo = await res.json().catch(() => null);
    throw new Error(corpo?.erro ?? 'Não foi possível excluir a igreja.');
  }
}
