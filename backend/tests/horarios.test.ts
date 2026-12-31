import './helpers/setupEnv.js';

import assert from 'node:assert/strict';
import { after, before, beforeEach, describe, it } from 'node:test';
import { randomUUID } from 'node:crypto';

import { instalarMocks } from './helpers/mockDeps.js';
import { buildApp } from '../src/app.js';

const mockState = instalarMocks();

describe('Rotas de horários (/api/horarios)', () => {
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

  it('POST /api/horarios valida horaFim > horaInicio e cria horário', async () => {
    const invalido = await app.inject({
      method: 'POST',
      url: '/api/horarios',
      headers: { authorization: `Bearer ${token}` },
      payload: {
        tipo: 'MISSA',
        diaSemana: 0,
        horaInicio: '10:00',
        horaFim: '09:00',
      },
    });
    assert.equal(invalido.statusCode, 400);

    const criado = await app.inject({
      method: 'POST',
      url: '/api/horarios',
      headers: { authorization: `Bearer ${token}` },
      payload: {
        tipo: 'MISSA',
        diaSemana: 0,
        horaInicio: '08:00',
        horaFim: '09:00',
        local: 'Matriz São Fidélis',
      },
    });
    assert.equal(criado.statusCode, 201);
    assert.equal(criado.json().horaInicio, '08:00');
  });

  it('POST /api/horarios/lote com substituirExistentes troca os registros e GET público filtra corretamente', async () => {
    await app.inject({
      method: 'POST',
      url: '/api/horarios',
      headers: { authorization: `Bearer ${token}` },
      payload: { tipo: 'CONFISSAO', diaSemana: 3, horaInicio: '16:00', local: 'Matriz' },
    });

    const lote = await app.inject({
      method: 'POST',
      url: '/api/horarios/lote',
      headers: { authorization: `Bearer ${token}` },
      payload: {
        substituirExistentes: true,
        horarios: [
          { tipo: 'MISSA', diaSemana: 0, horaInicio: '07:30', local: 'Matriz São Fidélis', ativo: true },
          { tipo: 'MISSA', diaSemana: 0, horaInicio: '19:00', local: 'Capela São José', ativo: false },
        ],
      },
    });
    assert.equal(lote.statusCode, 201);
    assert.equal(lote.json().length, 2);

    const publico = await app.inject({ method: 'GET', url: '/api/horarios?semanaCompleta=true' });
    assert.equal(publico.statusCode, 200);
    assert.equal(publico.json().dias.length, 7);
    assert.equal(publico.json().dias[0].horarios.length, 1);
    assert.equal(publico.json().dias[0].horarios[0].local, 'Matriz São Fidélis');

    const adminTodos = await app.inject({
      method: 'GET',
      url: '/api/horarios/admin/todos',
      headers: { authorization: `Bearer ${token}` },
    });
    assert.equal(adminTodos.statusCode, 200);
    assert.equal(adminTodos.json().length, 2);
  });

  it('PUT e DELETE /api/horarios/:id validam contra valores salvos e retornam 404 se inexistente', async () => {
    const criado = (
      await app.inject({
        method: 'POST',
        url: '/api/horarios',
        headers: { authorization: `Bearer ${token}` },
        payload: { tipo: 'ADORACAO', diaSemana: 5, horaInicio: '18:00', horaFim: '19:00' },
      })
    ).json();

    const invalido = await app.inject({
      method: 'PUT',
      url: `/api/horarios/${criado.id}`,
      headers: { authorization: `Bearer ${token}` },
      payload: { horaInicio: '20:00' },
    });
    assert.equal(invalido.statusCode, 400);

    const ok = await app.inject({
      method: 'PUT',
      url: `/api/horarios/${criado.id}`,
      headers: { authorization: `Bearer ${token}` },
      payload: { local: 'Matriz São Fidélis' },
    });
    assert.equal(ok.statusCode, 200);
    assert.equal(ok.json().ativo, true);
    assert.equal(ok.json().local, 'Matriz São Fidélis');

    const delOk = await app.inject({
      method: 'DELETE',
      url: `/api/horarios/${criado.id}`,
      headers: { authorization: `Bearer ${token}` },
    });
    assert.equal(delOk.statusCode, 204);

    const del404 = await app.inject({
      method: 'DELETE',
      url: `/api/horarios/${criado.id}`,
      headers: { authorization: `Bearer ${token}` },
    });
    assert.equal(del404.statusCode, 404);
  });
});
