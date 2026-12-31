---
tipo: modulo
projeto: api-paroquia-sf
status: ativo
criado: 2026-12-15
atualizado: 2026-12-22
tags:
  - projeto/api-paroquia-sf
  - tipo/modulo
  - seguranca
---

# 🔐 Módulo de Autenticação e Segurança

Hub: [[00-Home]] | Índice: [[_Indice-Modulos]] | Arquitetura: [[Visao-Geral]] | Sessão: [[2026-12-15-Sessao-02]] | Roadmap: [[Ideias-Futuras]]

## Propósito
Proteger o acesso ao Painel Administrativo (`/admin`) e endurecer a superfície pública da API (CORS, rate limit, tratamento seguro de erros e gestão de credenciais).

## Arquivos Principais
- **Backend**:
  - `backend/src/schemas/auth.schema.ts` — schemas Zod para login e alteração de senha (`alterarSenhaBodySchema`, `alterarSenhaResponseSchema`).
  - `backend/src/routes/auth.routes.ts` — `POST /auth/login` e `PUT /auth/senha` (registradas com e sem `/api`).
  - `backend/src/plugins/auth.ts` — `@fastify/jwt` e decorator `app.authenticate`.
  - `backend/src/config/env.ts` — `FRONTEND_URL` (suporta lista separada por vírgula) e helper `obterOrigensPermitidas`.
  - `backend/src/app.ts` — `trustProxy: true`, CORS restrito a `FRONTEND_URL`, `@fastify/rate-limit` opt-in e `setErrorHandler` global.
  - `backend/api/index.ts` — oculta `mensagem` interna e `stack` quando `NODE_ENV === 'production'`.
  - `backend/prisma/seed.ts` — seed seguro lendo `SEED_ADMIN_EMAIL`, `SEED_ADMIN_SENHA` e `SEED_ADMIN_NOME` (sem credenciais hardcoded).
  - `backend/.env.example` — documentação de todas as variáveis de ambiente.
  - `backend/tests/auth.test.ts` — testes automatizados de login, rate limit e troca de senha.
- **Frontend**:
  - `src/api/auth.ts` — funções `login()` e `alterarSenha()`.
  - `src/context/AuthContext.tsx` e `src/context/useAuth.ts` — provider e hook separados para compatibilidade com React Refresh.
  - `src/components/admin/RotaProtegida.tsx` e `src/pages/admin/Login.tsx`.
  - `src/components/admin/ModalAlterarSenha.tsx` — modal de troca de senha com validação client-side e feedback.
  - `src/pages/admin/PainelAdmin.tsx` — botão **"Alterar senha"** no cabeçalho do painel.

## Endpoints e Proteções
- `POST /api/auth/login` (e `/auth/login`):
  - Rate limit de **5 tentativas/minuto por IP** (`@fastify/rate-limit`).
  - Retorna `429` no formato `{ erro: string }` ao exceder o limite.
- `PUT /api/auth/senha` (e `/auth/senha`):
  - Autenticada (`onRequest: [app.authenticate]`) + rate limit de **10 tentativas/minuto por IP**.
  - Exige `senhaAtual` e `novaSenha` (8 a 128 caracteres, diferente da atual).
  - Senha atual incorreta retorna **`400`** (não `401`) para evitar logout acidental no frontend.
  - Hash gerado com `bcryptjs` (cost 12).
- **CORS**: permite apenas origens presentes em `FRONTEND_URL` (lista separada por vírgula) e requisições sem header `Origin` (cron `/ping`, `curl`, healthchecks).
- **Erros**:
  - Zod validation → `400 { erro }`
  - Prisma `P2025` → `404 { erro: 'Registro não encontrado' }`
  - Prisma `P2002` → `409 { erro: 'Registro já existente' }`
  - `4xx` / `429` → `{ erro }`
  - `500` → em produção devolve `{ erro: 'Erro interno' }` (log completo fica apenas no servidor).

## Histórico Recente
- **2026-12-22 ([[2026-12-22-Sessao-04]])**: Extraído `useAuth`/`AuthContext` para `src/context/useAuth.ts` (`react-refresh/only-export-components`), recriado `backend/.env.example` e adicionada suíte de testes em `backend/tests/auth.test.ts`.
- **2026-12-15 ([[2026-12-15-Sessao-02]])**: Implementados todos os itens de segurança do item 7 de [[Ideias-Futuras]], incluindo `prisma/seed.ts`, CORS restrito, rate limit, `PUT /auth/senha` e modal no Painel Admin.
