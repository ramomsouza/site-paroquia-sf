---
tipo: contexto
projeto: api-paroquia-sf
status: ativo
criado: 2026-12-10
atualizado: 2026-12-16
tags:
  - projeto/api-paroquia-sf
  - tipo/contexto
---

# ⚡ Contexto Ativo — API-Paroquia-SF

> **Leia este arquivo primeiro ao abrir uma nova sessão.**
> Hub principal: [[00-Home]] | Última sessão: [[2026-12-16-Sessao-03]]

## Onde Paramos
- **Repositório unificado** em `site-paroquia-sf/`: frontend React+Vite+Tailwind na raiz (`src/`), API Fastify+Prisma+Supabase em `backend/`, e cérebro em `brain/`.
- Sessão 01 ([[2026-12-10-Sessao-01]]): [[Modulo-Horarios]], [[Modulo-Artigos]], [[Modulo-Padres]], [[Modulo-Igrejas]], **Painel Administrativo Único** (`/admin`) e unificação do repo.
- Sessão 02 ([[2026-12-15-Sessao-02]]):
  - **Intenções sem WhatsApp**: `/intencoes` reformulada com aviso explícito e orientações presenciais (Secretaria ou antes das missas); ajustes em `Home.tsx`, `Contacts.tsx` e `Services.tsx`.
  - **Segurança completa ([[Modulo-Autenticacao]] / [[Ideias-Futuras]] item 7)**: `prisma/seed.ts` por env, `backend/.env.example`, CORS restrito a `FRONTEND_URL`, `@fastify/rate-limit` no login (5/min) e troca de senha (10/min), `setErrorHandler` seguro (`P2025`→`404`, `P2002`→`409`, `500` genérico em produção), `api/index.ts` sem `stack` em produção, `PUT /auth/senha` e modal **"Alterar senha"** no `/admin`.
- Sessão 03 ([[2026-12-16-Sessao-03]]):
  - **Deploy full-Vercel**: frontend e backend rodam na Vercel (2 projetos no mesmo repo). Criado `vercel.json` na raiz (`/(.*)` → `/index.html`) para corrigir o `404` em `/admin` e rotas diretas do React Router.

## ⚠️ Deploy pendente
- **Commitar e dar `git push`** no novo `vercel.json` na raiz (e nos arquivos não rastreados `backend/prisma/migrations/20261210180000_horarios_categorias_destaque/` e `backend/.env.example`) para disparar o redeploy na Vercel.
- **Projeto Frontend na Vercel** (raiz, preset `Vite`): conferir `VITE_API_URL=https://<url-do-back>.vercel.app/api`.
- **Projeto Backend na Vercel** (`Root Directory = backend`, preset `Other`): conferir variáveis obrigatórias e `FRONTEND_URL=https://<url-do-front>.vercel.app` para o CORS não bloquear o frontend.
- Aplicar migrations pendentes no Supabase (`20261210180000_horarios_categorias_destaque` e `20261210233000_padres_e_igrejas`) via `npm run prisma:deploy`.
- Trocar a senha do admin em produção usando o modal **"Alterar senha"** em `/admin` (e limpar o repo antigo `api-paroquia-sf` caso ainda tenha `prisma/seed.js`).

## Decisões Críticas Vigentes (Não Quebrar)
- [[ADR-001-Categorias-Fixas-No-Codigo]] — categorias validadas no Zod, coluna segue VARCHAR.
- Erros sempre no formato `{ erro: string }` via `setErrorHandler` em `backend/src/app.ts` (`500` genérico em produção).
- `PUT /auth/senha` retorna `400` (e não `401`) para senha atual incorreta, evitando logout automático no frontend.
- Rotas registradas duas vezes: com prefixo `/api/...` e sem.

## Próximos Passos Imediatos
1. Executar o checklist de deploy/produção acima ([[Backlog-e-Bugs]]).
2. Escolher próxima feature: Eventos, Pastorais/Comunidades ou Páginas/Documentos → [[Ideias-Futuras]].

## Bloqueios ou Atenções
- `package-lock.json` fora de sincronia (`npm ci` falha). Ver [[Backlog-e-Bugs]].
- 11 erros de ESLint pré-existentes fora dos arquivos alterados na Sessão 02.
