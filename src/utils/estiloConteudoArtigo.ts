// Classes compartilhadas entre o Editor (TipTap), a Pré-visualização no Admin
// e a página pública do artigo (ArticleDetail.tsx), garantindo fidelidade 1:1.
export const CLASSES_CONTEUDO_ARTIGO =
  'text-cinza-escuro text-[18px] leading-[1.8] ' +
  '[&_p]:mb-[18px] ' +
  '[&_h2]:text-marrom-escuro [&_h2]:text-[26px] md:[&_h2]:text-[28px] [&_h2]:font-bold [&_h2]:leading-snug [&_h2]:mt-[30px] [&_h2]:mb-[14px] ' +
  '[&_h3]:text-marrom-escuro [&_h3]:text-[21px] md:[&_h3]:text-[22px] [&_h3]:font-bold [&_h3]:leading-snug [&_h3]:mt-[24px] [&_h3]:mb-[10px] ' +
  '[&_ul]:list-disc [&_ul]:pl-[26px] [&_ul]:mb-[18px] [&_li]:mb-[6px] ' +
  '[&_ol]:list-decimal [&_ol]:pl-[26px] [&_ol]:mb-[18px] ' +
  '[&_blockquote]:border-l-[4px] [&_blockquote]:border-mostarda [&_blockquote]:bg-branco-amarelado/60 [&_blockquote]:px-[18px] [&_blockquote]:py-[12px] [&_blockquote]:rounded-r-[8px] [&_blockquote]:italic [&_blockquote]:text-marrom-escuro [&_blockquote]:my-[20px] [&_blockquote_p:last-child]:mb-0 ' +
  '[&_hr]:border-0 [&_hr]:h-[1px] [&_hr]:bg-marrom-claro/30 [&_hr]:my-[28px] ' +
  '[&_a]:text-marrom-escuro [&_a]:font-semibold [&_a]:underline [&_a]:decoration-mostarda [&_a]:decoration-2 [&_a]:underline-offset-2 hover:[&_a]:text-mostarda ' +
  '[&_strong]:text-marrom-escuro [&_strong]:font-bold ' +
  '[&_img]:my-[22px] [&_img]:rounded-[10px] [&_img]:max-w-full [&_img]:h-auto [&_img]:mx-auto [&_img]:shadow-sm';

// Extrai texto puro de um HTML do editor para contagem e geração automática de resumo
export function extrairTextoDeHtml(html: string): string {
  if (!html) return '';
  return html
    .replace(/<\/(p|h2|h3|li|blockquote|div)>/gi, ' ')
    .replace(/<br\s*\/?>/gi, ' ')
    .replace(/<[^>]*>/g, '')
    .replace(/&nbsp;/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function gerarSlugPrevia(titulo: string): string {
  return titulo
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-');
}
