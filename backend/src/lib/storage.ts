import { env } from '../config/env.js';
import { supabaseAdmin } from './supabase.js';

interface LoggerLike {
  warn: (obj: unknown, msg?: string) => void;
}

/**
 * Extrai o caminho interno do objeto dentro do bucket do Supabase Storage
 * a partir de uma URL pública. Retorna `null` para URLs externas, de outros
 * buckets ou com segmentos inválidos (ex.: `..`).
 */
export function extrairCaminhoStorage(
  url: string,
  supabaseUrl: string = env.SUPABASE_URL,
  bucket: string = env.SUPABASE_STORAGE_BUCKET
): string | null {
  if (!url || !supabaseUrl || !bucket) return null;

  const base = supabaseUrl.trim().replace(/\/+$/, '');
  const prefixo = `${base}/storage/v1/object/public/${bucket}/`;

  if (!url.startsWith(prefixo)) return null;

  const restante = url.slice(prefixo.length).split(/[?#]/, 1)[0] ?? '';
  if (!restante) return null;

  let decodificado: string;
  try {
    decodificado = decodeURIComponent(restante);
  } catch {
    return null;
  }

  const limpo = decodificado.replace(/^\/+/, '');
  if (!limpo) return null;

  const segmentos = limpo.split('/');
  if (segmentos.some((s) => s === '' || s === '.' || s === '..')) {
    return null;
  }

  return limpo;
}

/**
 * Remove uma imagem do Supabase Storage em modo best-effort.
 * Nunca lança exceção para não bloquear a atualização ou exclusão do artigo.
 */
export async function removerImagemDoStorage(
  url: string | null | undefined,
  logger?: LoggerLike
): Promise<boolean> {
  if (!url) return false;

  const caminho = extrairCaminhoStorage(url);
  if (!caminho) return false;

  try {
    const { error } = await supabaseAdmin.storage
      .from(env.SUPABASE_STORAGE_BUCKET)
      .remove([caminho]);

    if (error) {
      logger?.warn(
        { err: error, caminho },
        'Não foi possível remover imagem órfã do Supabase Storage'
      );
      return false;
    }

    return true;
  } catch (err) {
    logger?.warn(
      { err, caminho },
      'Erro inesperado ao remover imagem órfã do Supabase Storage'
    );
    return false;
  }
}
