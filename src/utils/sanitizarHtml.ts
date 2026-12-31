import DOMPurify from 'dompurify';

export function sanitizarHtml(html: string): string {
  const limpo = DOMPurify.sanitize(html, {
    ALLOWED_TAGS: [
      'p',
      'br',
      'strong',
      'b',
      'em',
      'i',
      'u',
      's',
      'h1',
      'h2',
      'h3',
      'h4',
      'h5',
      'h6',
      'ul',
      'ol',
      'li',
      'blockquote',
      'pre',
      'code',
      'hr',
      'a',
      'img',
      'span',
    ],
    ALLOWED_ATTR: ['href', 'title', 'target', 'rel', 'src', 'alt', 'width', 'height'],
    ALLOW_DATA_ATTR: false,
  });

  // Garante rel="noopener noreferrer" em links que abrem em nova aba
  return limpo.replace(
    /<a\b([^>]*\btarget=["']_blank["'][^>]*)>/gi,
    (_match, attrs: string) => {
      if (/\brel=/i.test(attrs)) return `<a${attrs}>`;
      return `<a${attrs} rel="noopener noreferrer">`;
    }
  );
}
