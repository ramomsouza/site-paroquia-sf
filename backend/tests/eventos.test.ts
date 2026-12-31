import './helpers/setupEnv.js';

import assert from 'node:assert/strict';
import { after, before, beforeEach, describe, it } from 'node:test';
import { randomUUID } from 'node:crypto';

import { instalarMocks } from './helpers/mockDeps.js';
import { buildApp } from '../src/app.js';

const mockState = instalarMocks();

describe('Rotas de eventos (/api/eventos)', () => {
  let app: Awaited<ReturnType<typeof buildApp>>;
  let token: string;
  let adminId: string;

  before(async () => {
    app = await buildApp();
    await app.ready();
    adminId = randomUUID();
    token = app.jwt.sign({
      id: adminId,
      nome: 'Admin Teste',
      email: 'admin@paroquia.test',
      tokenVersion: 0,
    });
  });

  after(async () => {
    await app.close();
  });

  beforeEach(() => {
    mockState.resetar();
    mockState.admins.push({
      id: adminId,
      nome: 'Admin Teste',
      email: 'admin@paroquia.test',
      senhaHash: 'hash',
      tokenVersion: 0,
      criadoEm: new Date(),
    });
  });

  it('POST /api/eventos valida fim >= inicio e exige autenticação', async () => {
    const semToken = await app.inject({
      method: 'POST',
      url: '/api/eventos',
      payload: {
        titulo: 'Festa do Padroeiro',
        descricao: 'Celebração solene',
        inicio: '2026-04-24T19:00:00.000Z',
      },
    });
    assert.equal(semToken.statusCode, 401);

    const invalido = await app.inject({
      method: 'POST',
      url: '/api/eventos',
      headers: { authorization: `Bearer ${token}` },
      payload: {
        titulo: 'Retiro Paroquial',
        descricao: 'Fim de semana de espiritualidade',
        inicio: '2026-05-10T18:00:00.000Z',
        fim: '2026-05-09T18:00:00.000Z',
      },
    });
    assert.equal(invalido.statusCode, 400);

    const criado = await app.inject({
      method: 'POST',
      url: '/api/eventos',
      headers: { authorization: `Bearer ${token}` },
      payload: {
        titulo: 'Festa de São Fidélis',
        descricao: 'Programação completa da festa do padroeiro.',
        inicio: '2026-04-24T19:00:00.000Z',
        fim: '2026-04-26T22:00:00.000Z',
        local: 'Santuário São Fidélis',
        publicado: true,
      },
    });
    assert.equal(criado.statusCode, 201);
    assert.equal(criado.json().slug, 'festa-de-sao-fidelis');
  });

  it('GET /api/eventos?de=&ate= filtra publicados e GET /:slug inclui artigos vinculados', async () => {
    const ev1 = (
      await app.inject({
        method: 'POST',
        url: '/api/eventos',
        headers: { authorization: `Bearer ${token}` },
        payload: {
          titulo: 'Quermesse de São Fidélis',
          descricao: 'Comidas típicas e música ao vivo.',
          inicio: '2026-06-12T20:00:00.000Z',
          local: 'Praça da Matriz',
          publicado: true,
        },
      })
    ).json();

    await app.inject({
      method: 'POST',
      url: '/api/eventos',
      headers: { authorization: `Bearer ${token}` },
      payload: {
        titulo: 'Rascunho Interno',
        descricao: 'Não deve aparecer no site.',
        inicio: '2026-06-15T18:00:00.000Z',
        publicado: false,
      },
    });

    await app.inject({
      method: 'POST',
      url: '/api/eventos',
      headers: { authorization: `Bearer ${token}` },
      payload: {
        titulo: 'Retiro de Advento',
        descricao: 'Preparação para o Natal.',
        inicio: '2026-12-05T08:00:00.000Z',
        publicado: true,
      },
    });

    await app.inject({
      method: 'POST',
      url: '/api/artigos',
      headers: { authorization: `Bearer ${token}` },
      payload: {
        titulo: 'Confira a programação da Quermesse',
        conteudo: '<p>Tudo pronto para a quermesse.</p>',
        categoria: 'Eventos',
        publicado: true,
        eventoId: ev1.id,
      },
    });

    const junho = await app.inject({
      method: 'GET',
      url: '/api/eventos?de=2026-06-01&ate=2026-06-12',
    });
    assert.equal(junho.statusCode, 200);
    assert.equal(junho.json().length, 1);
    assert.equal(junho.json()[0].slug, 'quermesse-de-sao-fidelis');

    const detalhe = await app.inject({
      method: 'GET',
      url: '/api/eventos/quermesse-de-sao-fidelis',
    });
    assert.equal(detalhe.statusCode, 200);
    assert.equal(detalhe.json().artigos.length, 1);
    assert.equal(detalhe.json().artigos[0].titulo, 'Confira a programação da Quermesse');
  });

  it('PUT e DELETE /api/eventos/:id validam datas, limpam capa órfã e retornam 404 se inexistente', async () => {
    const capaAntiga =
      'https://teste.supabase.co/storage/v1/object/public/artigos-imagens/capa-evento-antiga.webp';
    const capaNova =
      'https://teste.supabase.co/storage/v1/object/public/artigos-imagens/capa-evento-nova.webp';

    const criado = (
      await app.inject({
        method: 'POST',
        url: '/api/eventos',
        headers: { authorization: `Bearer ${token}` },
        payload: {
          titulo: 'Encontro de Catequese',
          descricao: 'Encontro anual.',
          inicio: '2026-08-10T14:00:00.000Z',
          fim: '2026-08-10T17:00:00.000Z',
          imagemCapa: capaAntiga,
          publicado: true,
        },
      })
    ).json();

    const dataInvalida = await app.inject({
      method: 'PUT',
      url: `/api/eventos/${criado.id}`,
      headers: { authorization: `Bearer ${token}` },
      payload: { inicio: '2026-08-11T14:00:00.000Z' },
    });
    assert.equal(dataInvalida.statusCode, 400);

    const atualizado = await app.inject({
      method: 'PUT',
      url: `/api/eventos/${criado.id}`,
      headers: { authorization: `Bearer ${token}` },
      payload: { imagemCapa: capaNova },
    });
    assert.equal(atualizado.statusCode, 200);
    assert.deepEqual(mockState.storageRemovidos, [
      { bucket: 'artigos-imagens', paths: ['capa-evento-antiga.webp'] },
    ]);

    const removido = await app.inject({
      method: 'DELETE',
      url: `/api/eventos/${criado.id}`,
      headers: { authorization: `Bearer ${token}` },
    });
    assert.equal(removido.statusCode, 204);
    assert.deepEqual(mockState.storageRemovidos[1], {
      bucket: 'artigos-imagens',
      paths: ['capa-evento-nova.webp'],
    });

    const del404 = await app.inject({
      method: 'DELETE',
      url: `/api/eventos/${criado.id}`,
      headers: { authorization: `Bearer ${token}` },
    });
    assert.equal(del404.statusCode, 404);
  });
});
