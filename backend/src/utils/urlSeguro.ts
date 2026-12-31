import { z } from 'zod';

export function ehUrlHttpSegura(valor: string): boolean {
  try {
    const parsed = new URL(valor);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export const urlHttpSchema = z
  .string()
  .trim()
  .max(2000, 'URL muito longa')
  .refine(ehUrlHttpSegura, 'URL deve começar com http:// ou https://');

export const urlImagemFlexivelSchema = z
  .string()
  .trim()
  .max(1000, 'URL de imagem muito longa')
  .refine(
    (valor) =>
      (valor.startsWith('/') && !valor.startsWith('//')) || ehUrlHttpSegura(valor),
    'Informe uma URL válida (https://...) ou caminho local'
  );

// Extrai o src caso o admin cole a tag <iframe src="..."> inteira do Google Maps
export function extrairUrlEmbedMapa(valor: string): string {
  const limpo = valor.trim();
  if (!limpo) return '';
  const matchSrc = limpo.match(/src=["']([^"']+)["']/i);
  return (matchSrc ? matchSrc[1]! : limpo).trim();
}

export function ehUrlGoogleMapsEmbed(valor: string): boolean {
  if (valor === '') return true;
  if (valor.length > 2000) return false;
  try {
    const parsed = new URL(valor);
    return (
      parsed.protocol === 'https:' &&
      parsed.hostname === 'www.google.com' &&
      parsed.pathname.startsWith('/maps/embed')
    );
  } catch {
    return false;
  }
}

export const mapaEmbedSchema = z
  .string()
  .max(4000, 'Código/link do mapa muito longo')
  .transform(extrairUrlEmbedMapa)
  .refine(
    ehUrlGoogleMapsEmbed,
    'Use o link de incorporação (Embed) do Google Maps (Compartilhar -> Incorporar um mapa)'
  );
