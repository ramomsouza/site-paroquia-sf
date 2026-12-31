import { randomUUID } from 'node:crypto';
import type { FastifyInstance } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import { z } from 'zod';

import { env } from '../config/env.js';
import { supabaseAdmin } from '../lib/supabase.js';
import { erroResponseSchema } from '../schemas/common.schema.js';

const TIPOS_PERMITIDOS = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/gif']);

// Limite compatível com o teto de 4,5 MB das Vercel Serverless Functions
const TAMANHO_MAXIMO_MB = 4;
const TAMANHO_MAXIMO_BYTES = TAMANHO_MAXIMO_MB * 1024 * 1024;

// Nenhuma imagem do site precisa ser mais larga que 1600px (cobre telas retina 2x)
const LARGURA_MAXIMA_PX = 1600;
const QUALIDADE_WEBP = 80;
const LIMITE_PIXELS_ENTRADA = 40_000_000;

const uploadResponseSchema = z.object({
  url: z.url(),
});

type TipoImagemReal = 'jpeg' | 'png' | 'webp' | 'gif';

/** Valida a assinatura binária real (magic bytes) para impedir bypass por mimetype ou SVG. */
export function detectarTipoImagemReal(buf: Buffer): TipoImagemReal | null {
  if (buf.length < 12) return null;

  // JPEG: FF D8 FF
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) {
    return 'jpeg';
  }

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buf[0] === 0x89 &&
    buf[1] === 0x50 &&
    buf[2] === 0x4e &&
    buf[3] === 0x47 &&
    buf[4] === 0x0d &&
    buf[5] === 0x0a &&
    buf[6] === 0x1a &&
    buf[7] === 0x0a
  ) {
    return 'png';
  }

  // WebP: "RIFF" .... "WEBP"
  if (
    buf.toString('ascii', 0, 4) === 'RIFF' &&
    buf.toString('ascii', 8, 12) === 'WEBP'
  ) {
    return 'webp';
  }

  // GIF: "GIF87a" ou "GIF89a"
  const headerGif = buf.toString('ascii', 0, 6);
  if (headerGif === 'GIF87a' || headerGif === 'GIF89a') {
    return 'gif';
  }

  return null;
}

export async function uploadRoutes(app: FastifyInstance) {
  const server = app.withTypeProvider<ZodTypeProvider>();

  server.post(
    '/imagem',
    {
      onRequest: [app.authenticate],
      config: {
        rateLimit: {
          max: 30,
          timeWindow: '1 minute',
        },
      },
      schema: {
        response: {
          201: uploadResponseSchema,
          400: erroResponseSchema,
          413: erroResponseSchema,
          429: erroResponseSchema,
          502: erroResponseSchema,
        },
      },
    },
    async (request, reply) => {
      const arquivo = await request.file({
        limits: { fileSize: TAMANHO_MAXIMO_BYTES },
      });

      if (!arquivo) {
        return reply.code(400).send({ erro: 'Nenhum arquivo enviado' });
      }

      if (!TIPOS_PERMITIDOS.has(arquivo.mimetype)) {
        return reply
          .code(400)
          .send({ erro: 'Formato não suportado. Use JPG, PNG, WEBP ou GIF.' });
      }

      let bufferOriginal: Buffer;
      try {
        bufferOriginal = await arquivo.toBuffer();
      } catch (err) {
        const codigo = (err as { code?: string })?.code;
        if (codigo === 'FST_REQ_FILE_TOO_LARGE' || arquivo.file.truncated) {
          return reply
            .code(413)
            .send({ erro: `Arquivo muito grande (máximo ${TAMANHO_MAXIMO_MB} MB)` });
        }
        request.log.error(err);
        return reply.code(400).send({ erro: 'Falha ao ler o arquivo enviado' });
      }

      const tipoReal = detectarTipoImagemReal(bufferOriginal);
      if (!tipoReal) {
        return reply.code(400).send({
          erro: 'Arquivo inválido ou corrompido. Envie uma imagem real JPG, PNG, WEBP ou GIF.',
        });
      }

      let bufferFinal: Buffer;
      let contentType: string;
      let extensaoFinal: string;

      try {
        const { default: sharp } = await import('sharp');

        if (tipoReal === 'gif') {
          // Reprocessa o GIF preservando animação e removendo payloads embutidos
          bufferFinal = await sharp(bufferOriginal, {
            animated: true,
            limitInputPixels: LIMITE_PIXELS_ENTRADA,
          })
            .resize({ width: LARGURA_MAXIMA_PX, withoutEnlargement: true })
            .gif()
            .toBuffer();
          contentType = 'image/gif';
          extensaoFinal = 'gif';
        } else {
          // .rotate() aplica a orientação EXIF (evita fotos de celular salvas deitadas)
          bufferFinal = await sharp(bufferOriginal, {
            limitInputPixels: LIMITE_PIXELS_ENTRADA,
          })
            .rotate()
            .resize({ width: LARGURA_MAXIMA_PX, withoutEnlargement: true })
            .webp({ quality: QUALIDADE_WEBP })
            .toBuffer();
          contentType = 'image/webp';
          extensaoFinal = 'webp';
        }
      } catch (err) {
        request.log.error(err);
        return reply.code(400).send({ erro: 'Não foi possível processar essa imagem' });
      }

      const nomeArquivo = `${randomUUID()}.${extensaoFinal}`;

      const { error } = await supabaseAdmin.storage
        .from(env.SUPABASE_STORAGE_BUCKET)
        .upload(nomeArquivo, bufferFinal, {
          contentType,
          upsert: false,
        });

      if (error) {
        request.log.error(error);
        return reply.code(502).send({ erro: 'Falha ao enviar imagem para o storage' });
      }

      const { data } = supabaseAdmin.storage
        .from(env.SUPABASE_STORAGE_BUCKET)
        .getPublicUrl(nomeArquivo);

      return reply.code(201).send({ url: data.publicUrl });
    }
  );
}
