import './helpers/setupEnv.js';

import assert from 'node:assert/strict';
import { after, before, beforeEach, describe, it } from 'node:test';
import { randomUUID } from 'node:crypto';

import { instalarMocks } from './helpers/mockDeps.js';
import { buildApp } from '../src/app.js';

const mockState = instalarMocks();

const BASE_STORAGE = 'https://teste.supabase.co/storage/v1/object/public/artigos-imagens';

describe('Rotas de artigos (/api/artigos)', () => {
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

  it('GET /api/artigos/categorias devolve categorias fixas com rótulos', async () => {
    const res = await app.inject({ method: 'GET', url: '/api/artigos/categorias' });
    assert.equal(res.statusCode, 200);
    const lista = res.json();
    assert.equal(lista.length, 5);
    assert.deepEqual(lista[0], { valor: 'Noticias', rotulo: 'Notícias' });
  });

  it('POST /api/artigos cria artigo, deduplica slug e filtra na listagem pública sem conteudo', async () => {
    const capa1 = `${BASE_STORAGE}/capa-1.webp`;

    const r1 = await app.inject({
      method: 'POST',
      url: '/api/artigos',
      headers: { authorization: `Bearer ${token}` },
      payload: {
        titulo: 'Festa de São Fidélis',
        resumo: 'Programação oficial da festa.',
        conteudo: '<p>Conteúdo completo 1</p>',
        imagemCapa: capa1,
        categoria: 'Eventos',
        publicado: true,
        destaque: true,
      },
    });
    assert.equal(r1.statusCode, 201);
    const a1 = r1.json();
    assert.equal(a1.slug, 'festa-de-sao-fidelis');
    assert.ok(a1.dataPublicacao);

    const r2 = await app.inject({
      method: 'POST',
      url: '/api/artigos',
      headers: { authorization: `Bearer ${token}` },
      payload: {
        titulo: 'Festa de São Fidélis',
        resumo: 'Rascunho duplicado.',
        conteudo: '<p>Conteúdo completo 2</p>',
        categoria: 'Avisos',
        publicado: false,
      },
    });
    assert.equal(r2.statusCode, 201);
    const a2 = r2.json();
    assert.notEqual(a2.slug, a1.slug);
    assert.equal(a2.dataPublicacao, null);

    // Listagem pública: omite conteudo e exclui rascunho
    const listagem = await app.inject({
      method: 'GET',
      url: '/api/artigos?categoria=Eventos&destaque=true&busca=festa',
    });
    assert.equal(listagem.statusCode, 200);
    const dados = listagem.json();
    assert.equal(dados.total, 1);
    assert.equal(dados.artigos[0].slug, a1.slug);
    assert.equal('conteudo' in dados.artigos[0], false);

    // Detalhe por slug: publicado -> 200; rascunho -> 404
    const pubDetalhe = await app.inject({ method: 'GET', url: `/api/artigos/${a1.slug}` });
    assert.equal(pubDetalhe.statusCode, 200);
    assert.equal(pubDetalhe.json().conteudo, '<p>Conteúdo completo 1</p>');

    const rascDetalhe = await app.inject({ method: 'GET', url: `/api/artigos/${a2.slug}` });
    assert.equal(rascDetalhe.statusCode, 404);
  });

  it('GET /api/artigos/admin/todos pagina sem conteudo, filtra status/busca e retorna resumo', async () => {
    for (let i = 1; i <= 4; i++) {
      await app.inject({
        method: 'POST',
        url: '/api/artigos',
        headers: { authorization: `Bearer ${token}` },
        payload: {
          titulo: i % 2 === 0 ? `Aviso importante ${i}` : `Notícia ${i}`,
          resumo: `Resumo ${i}`,
          conteudo: `<p>Texto grande ${i}</p>`,
          categoria: i % 2 === 0 ? 'Avisos' : 'Noticias',
          publicado: i <= 3,
          destaque: i === 2,
        },
      });
    }

    const pagina1 = await app.inject({
      method: 'GET',
      url: '/api/artigos/admin/todos?pagina=1&porPagina=2',
      headers: { authorization: `Bearer ${token}` },
    });
    assert.equal(pagina1.statusCode, 200);
    const b1 = pagina1.json();
    assert.equal(b1.total, 4);
    assert.equal(b1.pagina, 1);
    assert.equal(b1.porPagina, 2);
    assert.equal(b1.artigos.length, 2);
    assert.equal('conteudo' in b1.artigos[0], false);
    assert.deepEqual(b1.resumo, { total: 4, publicados: 3, rascunhos: 1, destaques: 1 });

    const rascunhos = await app.inject({
      method: 'GET',
      url: '/api/artigos/admin/todos?status=rascunhos',
      headers: { authorization: `Bearer ${token}` },
    });
    assert.equal(rascunhos.statusCode, 200);
    assert.equal(rascunhos.json().total, 1);
    assert.equal(rascunhos.json().resumo.total, 4);

    const busca = await app.inject({
      method: 'GET',
      url: '/api/artigos/admin/todos?busca=aviso',
      headers: { authorization: `Bearer ${token}` },
    });
    assert.equal(busca.statusCode, 200);
    assert.equal(busca.json().total, 2);

    // GET /admin/:id devolve conteudo completo e 404 para inexistente
    const id = b1.artigos[0].id;
    const detalheAdmin = await app.inject({
      method: 'GET',
      url: `/api/artigos/admin/${id}`,
      headers: { authorization: `Bearer ${token}` },
    });
    assert.equal(detalheAdmin.statusCode, 200);
    assert.equal(typeof detalheAdmin.json().conteudo, 'string');

    const naoExiste = await app.inject({
      method: 'GET',
      url: `/api/artigos/admin/${randomUUID()}`,
      headers: { authorization: `Bearer ${token}` },
    });
    assert.equal(naoExiste.statusCode, 404);
  });

  it('PUT /api/artigos/:id faz edição parcial, define dataPublicacao na 1ª publicação e remove capa antiga', async () => {
    const capaAntiga = `${BASE_STORAGE}/antiga.webp`;
    const capaNova = `${BASE_STORAGE}/nova.webp`;

    const criadoRes = await app.inject({
      method: 'POST',
      url: '/api/artigos',
      headers: { authorization: `Bearer ${token}` },
      payload: {
        titulo: 'Artigo Inicial',
        conteudo: '<p>Inicial</p>',
        imagemCapa: capaAntiga,
        categoria: 'Noticias',
        publicado: false,
      },
    });
    const criado = criadoRes.json();

    const atualizadoRes = await app.inject({
      method: 'PUT',
      url: `/api/artigos/${criado.id}`,
      headers: { authorization: `Bearer ${token}` },
      payload: { publicado: true, imagemCapa: capaNova },
    });
    assert.equal(atualizadoRes.statusCode, 200);
    const atualizado = atualizadoRes.json();
    assert.equal(atualizado.titulo, 'Artigo Inicial');
    assert.equal(atualizado.publicado, true);
    assert.ok(atualizado.dataPublicacao);
    assert.deepEqual(mockState.storageRemovidos, [
      { bucket: 'artigos-imagens', paths: ['antiga.webp'] },
    ]);

    const inexistente = await app.inject({
      method: 'PUT',
      url: `/api/artigos/${randomUUID()}`,
      headers: { authorization: `Bearer ${token}` },
      payload: { titulo: 'Outro' },
    });
    assert.equal(inexistente.statusCode, 404);
  });

  it('DELETE /api/artigos/:id remove capa órfã, tolera erro no storage e retorna 404 se inexistente', async () => {
    const capa = `${BASE_STORAGE}/remover.webp`;

    const criadoRes = await app.inject({
      method: 'POST',
      url: '/api/artigos',
      headers: { authorization: `Bearer ${token}` },
      payload: {
        titulo: 'Artigo Para Remover',
        conteudo: '<p>Remover</p>',
        imagemCapa: capa,
      },
    });
    const { id } = criadoRes.json();

    // Mesmo se o storage falhar, a exclusão do artigo conclui com 204
    mockState.storageErro = { message: 'Falha simulada' };
    const delRes = await app.inject({
      method: 'DELETE',
      url: `/api/artigos/${id}`,
      headers: { authorization: `Bearer ${token}` },
    });
    assert.equal(delRes.statusCode, 204);
    assert.deepEqual(mockState.storageRemovidos, [
      { bucket: 'artigos-imagens', paths: ['remover.webp'] },
    ]);
    assert.equal(mockState.artigos.length, 0);

    const delInexistente = await app.inject({
      method: 'DELETE',
      url: `/api/artigos/${id}`,
      headers: { authorization: `Bearer ${token}` },
    });
    assert.equal(delInexistente.statusCode, 404);
  });
});
