import './helpers/setupEnv.js';

import assert from 'node:assert/strict';
import { after, before, beforeEach, describe, it } from 'node:test';
import { randomUUID } from 'node:crypto';
import bcrypt from 'bcryptjs';

import { instalarMocks } from './helpers/mockDeps.js';
import { buildApp } from '../src/app.js';

const mockState = instalarMocks();

describe('Rotas de autenticação (/api/auth)', () => {
  let app: Awaited<ReturnType<typeof buildApp>>;
  let adminId: string;
  let senhaHashOriginal: string;

  before(async () => {
    senhaHashOriginal = await bcrypt.hash('SenhaForte123!', 4);
    app = await buildApp();
    await app.ready();
  });

  after(async () => {
    await app.close();
  });

  beforeEach(() => {
    mockState.resetar();
    adminId = randomUUID();
    mockState.admins.push({
      id: adminId,
      nome: 'Admin Teste',
      email: 'admin@paroquia.test',
      senhaHash: senhaHashOriginal,
      tokenVersion: 0,
      criadoEm: new Date(),
    });
  });

  it('POST /api/auth/login valida credenciais e retorna token JWT', async () => {
    const invalidoBody = await app.inject({
      method: 'POST',
      url: '/api/auth/login',
      remoteAddress: '10.1.0.1',
      payload: { email: 'nao-e-email', senha: '' },
    });
    assert.equal(invalidoBody.statusCode, 400);
    assert.equal(typeof invalidoBody.json().erro, 'string');

    const errado = await app.inject({
      method: 'POST',
      url: '/api/auth/login',
      remoteAddress: '10.1.0.2',
      payload: { email: 'admin@paroquia.test', senha: 'SenhaErrada' },
    });
    assert.equal(errado.statusCode, 401);
    assert.equal(errado.json().erro, 'Email ou senha inválidos');

    const ok = await app.inject({
      method: 'POST',
      url: '/api/auth/login',
      remoteAddress: '10.1.0.3',
      payload: { email: '  ADMIN@paroquia.test ', senha: 'SenhaForte123!' },
    });
    assert.equal(ok.statusCode, 200);
    const corpo = ok.json();
    assert.equal(typeof corpo.token, 'string');
    assert.equal(corpo.admin.email, 'admin@paroquia.test');
  });

  it('POST /api/auth/login aplica rate limit de 5 tentativas por minuto', async () => {
    for (let i = 0; i < 5; i++) {
      const res = await app.inject({
        method: 'POST',
        url: '/api/auth/login',
        remoteAddress: '10.2.0.99',
        payload: { email: 'admin@paroquia.test', senha: 'errada' },
      });
      assert.equal(res.statusCode, 401);
    }

    const bloqueado = await app.inject({
      method: 'POST',
      url: '/api/auth/login',
      remoteAddress: '10.2.0.99',
      payload: { email: 'admin@paroquia.test', senha: 'errada' },
    });
    assert.equal(bloqueado.statusCode, 429);
    assert.match(bloqueado.json().erro, /Muitas tentativas/i);
  });

  it('PUT /api/auth/senha exige JWT, retorna 400 para senha atual incorreta e permite trocar senha', async () => {
    const semToken = await app.inject({
      method: 'PUT',
      url: '/api/auth/senha',
      remoteAddress: '10.3.0.1',
      payload: { senhaAtual: 'SenhaForte123!', novaSenha: 'NovaSenhaForte456!' },
    });
    assert.equal(semToken.statusCode, 401);

    const loginRes = await app.inject({
      method: 'POST',
      url: '/api/auth/login',
      remoteAddress: '10.3.0.2',
      payload: { email: 'admin@paroquia.test', senha: 'SenhaForte123!' },
    });
    const { token } = loginRes.json();

    const senhaErrada = await app.inject({
      method: 'PUT',
      url: '/api/auth/senha',
      remoteAddress: '10.3.0.2',
      headers: { authorization: `Bearer ${token}` },
      payload: { senhaAtual: 'Errada1234', novaSenha: 'NovaSenhaForte456!' },
    });
    assert.equal(senhaErrada.statusCode, 400);
    assert.equal(senhaErrada.json().erro, 'Senha atual incorreta');

    const trocaOk = await app.inject({
      method: 'PUT',
      url: '/api/auth/senha',
      remoteAddress: '10.3.0.2',
      headers: { authorization: `Bearer ${token}` },
      payload: { senhaAtual: 'SenhaForte123!', novaSenha: 'NovaSenhaForte456!' },
    });
    assert.equal(trocaOk.statusCode, 200);
    assert.match(trocaOk.json().mensagem, /Senha alterada com sucesso/i);

    // Token antigo deve ser revogado imediatamente após troca de senha
    const tokenRevogado = await app.inject({
      method: 'GET',
      url: '/api/artigos/admin/todos',
      headers: { authorization: `Bearer ${token}` },
    });
    assert.equal(tokenRevogado.statusCode, 401);

    const novoLoginAntigo = await app.inject({
      method: 'POST',
      url: '/api/auth/login',
      remoteAddress: '10.3.0.3',
      payload: { email: 'admin@paroquia.test', senha: 'SenhaForte123!' },
    });
    assert.equal(novoLoginAntigo.statusCode, 401);

    const novoLogin = await app.inject({
      method: 'POST',
      url: '/api/auth/login',
      remoteAddress: '10.3.0.4',
      payload: { email: 'admin@paroquia.test', senha: 'NovaSenhaForte456!' },
    });
    assert.equal(novoLogin.statusCode, 200);
  });
});
