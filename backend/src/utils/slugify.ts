/**
 * Gera um slug seguro para URL a partir de um texto.
 * - Remove acentos e símbolos
 * - Remove hífens nas pontas
 * - Garante fallback não vazio ("item")
 * - Limita o comprimento para nunca estourar a coluna VARCHAR mesmo com sufixo numérico
 */
export function gerarSlug(titulo: string, maxLength = 200): string {
  const base = titulo
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-+|-+$/g, '');

  const cortado = base.slice(0, maxLength).replace(/-+$/g, '');
  return cortado || 'item';
}

export function anexarSufixoSlug(slugBase: string, maxLength = 200): string {
  const sufixo = `-${Date.now()}`;
  const limiteBase = Math.max(1, maxLength - sufixo.length);
  const baseCortada = slugBase.slice(0, limiteBase).replace(/-+$/g, '') || 'item';
  return `${baseCortada}${sufixo}`;
}
