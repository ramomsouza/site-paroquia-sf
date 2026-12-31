import { API_URL } from './client';
import type {
  Artigo,
  ArtigoAdmin,
  AtualizarArtigoInput,
  CategoriaOption,
  CriarArtigoInput,
  FiltrosArtigos,
  FiltrosArtigosAdmin,
  ListaArtigosAdminResponse,
  ListaArtigosResponse,
} from '../types/artigo';

// ---------- Rotas públicas ----------

export async function listarArtigos(
  filtros: FiltrosArtigos = {}
): Promise<ListaArtigosResponse> {
  const params = new URLSearchParams();
  params.set('pagina', String(filtros.pagina ?? 1));
  params.set('porPagina', String(filtros.porPagina ?? 9));

  if (filtros.categoria) {
    params.set('categoria', filtros.categoria);
  }
  if (filtros.busca && filtros.busca.trim().length >= 2) {
    params.set('busca', filtros.busca.trim());
  }
  if (filtros.destaque !== undefined) {
    params.set('destaque', String(filtros.destaque));
  }

  const res = await fetch(`${API_URL}/artigos?${params.toString()}`);

  if (!res.ok) {
    const corpo = await res.json().catch(() => null);
    throw new Error(corpo?.erro ?? 'Não foi possível carregar os artigos.');
  }

  return res.json();
}

export async function listarCategorias(): Promise<CategoriaOption[]> {
  const res = await fetch(`${API_URL}/artigos/categorias`);

  if (!res.ok) {
    throw new Error('Não foi possível carregar as categorias.');
  }

  return res.json();
}

export async function buscarArtigoPorSlug(slug: string): Promise<Artigo> {
  const res = await fetch(`${API_URL}/artigos/${encodeURIComponent(slug)}`);

  if (res.status === 404) {
    throw new Error('Artigo não encontrado.');
  }

  if (!res.ok) {
    throw new Error('Não foi possível carregar o artigo.');
  }

  return res.json();
}

// ---------- Rotas de admin (exigem token JWT) ----------

export async function listarTodosArtigosAdmin(
  token: string,
  filtros: FiltrosArtigosAdmin = {}
): Promise<ListaArtigosAdminResponse> {
  const params = new URLSearchParams();
  params.set('pagina', String(filtros.pagina ?? 1));
  params.set('porPagina', String(filtros.porPagina ?? 15));

  if (filtros.status && filtros.status !== 'todos') {
    params.set('status', filtros.status);
  }
  if (filtros.categoria) {
    params.set('categoria', filtros.categoria);
  }
  if (filtros.busca && filtros.busca.trim().length > 0) {
    params.set('busca', filtros.busca.trim());
  }

  const res = await fetch(`${API_URL}/artigos/admin/todos?${params.toString()}`, {
    headers: { Authorization: `Bearer ${token}` },
  });

  if (res.status === 401) throw new Error('Não autorizado');
  if (!res.ok) {
    const corpo = await res.json().catch(() => null);
    throw new Error(corpo?.erro ?? 'Não foi possível carregar os artigos.');
  }

  return res.json();
}

export async function buscarArtigoAdminPorId(id: string, token: string): Promise<ArtigoAdmin> {
  const res = await fetch(`${API_URL}/artigos/admin/${id}`, {
    headers: { Authorization: `Bearer ${token}` },
  });

  if (res.status === 401) throw new Error('Não autorizado');
  if (res.status === 404) throw new Error('Artigo não encontrado.');
  if (!res.ok) {
    const corpo = await res.json().catch(() => null);
    throw new Error(corpo?.erro ?? 'Não foi possível carregar o artigo.');
  }

  return res.json();
}

export async function criarArtigo(dados: CriarArtigoInput, token: string): Promise<ArtigoAdmin> {
  const res = await fetch(`${API_URL}/artigos`, {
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
    throw new Error(corpo?.erro ?? 'Não foi possível salvar o artigo.');
  }

  return res.json();
}

export async function atualizarArtigo(
  id: string,
  dados: AtualizarArtigoInput,
  token: string
): Promise<ArtigoAdmin> {
  const res = await fetch(`${API_URL}/artigos/${id}`, {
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
    throw new Error(corpo?.erro ?? 'Não foi possível atualizar o artigo.');
  }

  return res.json();
}

export async function excluirArtigo(id: string, token: string): Promise<void> {
  const res = await fetch(`${API_URL}/artigos/${id}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${token}` },
  });

  if (res.status === 401) throw new Error('Não autorizado');
  if (!res.ok) {
    const corpo = await res.json().catch(() => null);
    throw new Error(corpo?.erro ?? 'Não foi possível excluir o artigo.');
  }
}
