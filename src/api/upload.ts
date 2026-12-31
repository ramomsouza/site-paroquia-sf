import { API_URL } from './client';

export const TAMANHO_MAXIMO_IMAGEM_MB = 4;
const TAMANHO_MAXIMO_BYTES = TAMANHO_MAXIMO_IMAGEM_MB * 1024 * 1024;
const TIPOS_IMAGEM_PERMITIDOS = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
]);

export async function enviarImagem(arquivo: File, token: string): Promise<string> {
  if (!TIPOS_IMAGEM_PERMITIDOS.has(arquivo.type)) {
    throw new Error('Formato não suportado. Use JPG, PNG, WEBP ou GIF.');
  }

  if (arquivo.size > TAMANHO_MAXIMO_BYTES) {
    throw new Error(
      `A imagem ultrapassa o limite de ${TAMANHO_MAXIMO_IMAGEM_MB} MB. Reduza o tamanho antes de enviar.`
    );
  }

  const formData = new FormData();
  formData.append('file', arquivo);

  const res = await fetch(`${API_URL}/upload/imagem`, {
    method: 'POST',
    headers: {
      // Não define Content-Type manualmente — o navegador precisa gerar
      // o boundary do multipart/form-data sozinho.
      Authorization: `Bearer ${token}`,
    },
    body: formData,
  });

  if (res.status === 401) {
    throw new Error('Não autorizado');
  }

  if (res.status === 413) {
    throw new Error(`Arquivo muito grande (máximo ${TAMANHO_MAXIMO_IMAGEM_MB} MB).`);
  }

  if (!res.ok) {
    const corpo = await res.json().catch(() => null);
    throw new Error(corpo?.erro ?? 'Não foi possível enviar a imagem.');
  }

  const data = await res.json();
  return data.url as string;
}
