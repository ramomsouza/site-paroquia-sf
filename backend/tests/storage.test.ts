import './helpers/setupEnv.js';

import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { extrairCaminhoStorage } from '../src/lib/storage.js';

describe('extrairCaminhoStorage', () => {
  const SUPABASE_URL = 'https://teste.supabase.co';
  const BUCKET = 'artigos-imagens';

  it('extrai caminho simples e com subdiretório', () => {
    assert.equal(
      extrairCaminhoStorage(
        `${SUPABASE_URL}/storage/v1/object/public/${BUCKET}/foto.webp`,
        SUPABASE_URL,
        BUCKET
      ),
      'foto.webp'
    );
    assert.equal(
      extrairCaminhoStorage(
        `${SUPABASE_URL}/storage/v1/object/public/${BUCKET}/capas/foto%20nova.webp?v=1#hash`,
        SUPABASE_URL,
        BUCKET
      ),
      'capas/foto nova.webp'
    );
  });

  it('retorna null para URLs externas, outro bucket ou path traversal', () => {
    assert.equal(
      extrairCaminhoStorage('https://cdn.exemplo.com/foto.webp', SUPABASE_URL, BUCKET),
      null
    );
    assert.equal(
      extrairCaminhoStorage(
        `${SUPABASE_URL}/storage/v1/object/public/outro-bucket/foto.webp`,
        SUPABASE_URL,
        BUCKET
      ),
      null
    );
    assert.equal(
      extrairCaminhoStorage(
        `${SUPABASE_URL}/storage/v1/object/public/${BUCKET}/../segredo.txt`,
        SUPABASE_URL,
        BUCKET
      ),
      null
    );
    assert.equal(
      extrairCaminhoStorage(
        `${SUPABASE_URL}/storage/v1/object/public/${BUCKET}/`,
        SUPABASE_URL,
        BUCKET
      ),
      null
    );
  });
});
