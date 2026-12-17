import { API_URL } from './client';
import type { LoginResponse } from '../types/auth';

export async function login(email: string, senha: string): Promise<LoginResponse> {
  let res: Response;
  try {
    res = await fetch(`${API_URL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, senha }),
    });
  } catch {
    throw new Error(
      `Não foi possível conectar à API (${API_URL}). Verifique sua conexão ou se o servidor está rodando.`
    );
  }

  if (res.status === 401) {
    throw new Error('Email ou senha inválidos.');
  }

  if (!res.ok) {
    const corpo = await res.json().catch(() => null);
    throw new Error(corpo?.erro ?? 'Não foi possível fazer login.');
  }

  return res.json();
}

export async function alterarSenha(
  token: string,
  senhaAtual: string,
  novaSenha: string
): Promise<{ mensagem: string }> {
  let res: Response;
  try {
    res = await fetch(`${API_URL}/auth/senha`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ senhaAtual, novaSenha }),
    });
  } catch {
    throw new Error(
      `Não foi possível conectar à API (${API_URL}). Verifique sua conexão ou se o servidor está rodando.`
    );
  }

  if (res.status === 401) {
    throw new Error('Não autorizado');
  }

  if (!res.ok) {
    const corpo = await res.json().catch(() => null);
    throw new Error(corpo?.erro ?? 'Não foi possível alterar a senha.');
  }

  return res.json();
}
