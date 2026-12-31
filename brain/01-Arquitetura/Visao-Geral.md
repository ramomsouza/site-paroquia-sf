---
tipo: arquitetura
projeto: api-paroquia-sf
status: ativo
criado: 2026-12-10
atualizado: 2026-12-22
tags:
  - projeto/api-paroquia-sf
  - tipo/arquitetura
---

# 🏗️ Visão Geral da Arquitetura — API-Paroquia-SF

Hub: [[00-Home]] | Contexto: [[00-Contexto-Ativo]] | Módulos: [[_Indice-Modulos]]

## Objetivo
Site e API do portal da Paróquia São Fidélis (repositório unificado `site-paroquia-sf`). Público: fiéis (portal e rotas públicas de leitura) e administradores da paróquia (painel único `/admin` e rotas protegidas por JWT).

## Stack Tecnológica
- **Frontend**: React 19 + TypeScript + Vite 7 + Tailwind CSS 3 + React Router 7 + TipTap 3 + ESLint 9
- **Runtime / Linguagem (API)**: Node.js + TypeScript (ESM, `module: NodeNext`)
- **Framework**: Fastify 5 + `fastify-type-provider-zod` (Zod 4 valida body/query/params e serializa respostas)
- **Banco**: Supabase Postgres via Prisma 6 (`DATABASE_URL` pooling 6543, `DIRECT_URL` 5432 para migrations); config em `backend/prisma.config.ts` (pronto para Prisma 7).
- **Storage**: Supabase Storage (bucket `artigos-imagens`), imagens comprimidas com `sharp` → WebP 1600px; limpeza best-effort de capas órfãs em `backend/src/lib/storage.ts`.
- **Auth & Segurança**: `@fastify/jwt` (token 8h) + `bcryptjs` (cost 12); decorator `app.authenticate`; `@fastify/rate-limit` opt-in (`POST /auth/login`: 5/min, `PUT /auth/senha`: 10/min); CORS restrito a `env.FRONTEND_URL` (lista separada por vírgula); `trustProxy: true`.
- **Seed**: `backend/prisma/seed.ts` lê `SEED_ADMIN_EMAIL`, `SEED_ADMIN_SENHA` e `SEED_ADMIN_NOME` via variáveis de ambiente (sem senha versionada).
- **Deploy**: Vercel para **frontend e backend** (2 projetos no mesmo repositório):
  - Frontend: raiz do repo (`vercel.json` reescreve `/(.*)` para `/index.html` para rotas SPA do React Router).
  - Backend: `Root Directory = backend` (`backend/api/index.ts` + `backend/vercel.json` reescrevendo tudo para `/api`). `/ping` mantém Supabase ativo (cron externo).
- **Testes**: suíte offline em `backend/tests/` usando `node:test` + `app.inject()` do Fastify (`npm run test:api`, 13 testes em 4 suítes cobrindo auth, artigos, horários e storage).

## Estrutura de Diretórios
```text
site-paroquia-sf/
├── src/                      # Frontend React + Vite + Tailwind
│   ├── api/                  # artigos.ts, auth.ts, client.ts, horarios.ts, igrejas.ts, padres.ts, upload.ts
│   ├── components/           # admin/*, HorariosSemanaCarousel.tsx, ArticleCard.tsx, ChurchCards.tsx, Header.tsx, Footer.tsx
│   ├── context/              # AuthContext.tsx, useAuth.ts
│   ├── pages/                # Home, Article, ArticleDetail, Horarios, Padres, IgrejaDetalhe, Intencoes, Services, Contacts, NotFound, admin/*, churchs/*
│   ├── types/                # artigo.ts, auth.ts, horario.ts, igreja.ts, padre.ts
│   └── utils/                # estiloConteudoArtigo.ts, formatarData.ts, googleCalendarParser.ts
├── backend/                  # API Fastify + Prisma + Supabase
│   ├── .env.example          # placeholders de todas as variáveis de ambiente
│   ├── api/index.ts          # handler serverless da Vercel (Root Directory = backend)
│   ├── prisma/               # schema.prisma, seed.ts e migrations/
│   ├── prisma.config.ts      # configuração Prisma (pronto para Prisma 7)
│   ├── src/                  # app.ts, server.ts, config/, lib/ (prisma, supabase, storage), plugins/, routes/, schemas/, utils/
│   └── tests/                # suíte offline node:test + app.inject() (npm run test:api)
├── vercel.json               # deploy do frontend SPA na Vercel (raiz)
├── netlify.toml              # legado do deploy anterior no Netlify
└── brain/                    # este cofre Obsidian
```

## Padrões
- Cada recurso = `src/schemas/<recurso>.schema.ts` + `src/routes/<recurso>.routes.ts`, registrado em `app.ts` **duas vezes** (`/api/<recurso>` e `/<recurso>`).
- Rotas públicas primeiro; admin com `onRequest: [app.authenticate]`. Em artigos, `/artigos/admin/todos` é **paginada sem `conteudo`** (retorna `{ artigos, total, pagina, porPagina, resumo }` + `GET /artigos/admin/:id` para edição); recursos menores usam listagem completa em `/admin/todos` (horários, padres) ou `/admin/todas` (igrejas).
- Erros: `{ erro: string }`. Validação → `400`, Prisma `P2025` → `404`, `P2002` → `409`, rate limit → `429`, `500` em produção → `{ erro: 'Erro interno' }` (sem stack trace em `app.ts` nem `api/index.ts`).
- Nomes de colunas em snake_case via `@map`, tabelas no plural via `@@map`.

## Fluxo Principal
```mermaid
flowchart LR
    Fiel[Fiel / site] -->|GET público| API[Fastify na Vercel]
    Admin[Admin] -->|JWT| API
    API --> Prisma --> PG[(Supabase Postgres)]
    API -->|upload imagem| ST[(Supabase Storage)]
    Cron[cron-job.org] -->|/ping| API
```

## Decisões Relacionadas
- [[ADR-001-Categorias-Fixas-No-Codigo]]
