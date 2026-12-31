---
tipo: contexto
projeto: api-paroquia-sf
status: ativo
criado: 2026-12-10
atualizado: 2026-12-22
tags:
  - projeto/api-paroquia-sf
  - tipo/contexto
---

# ⚡ Contexto Ativo — API-Paroquia-SF

> **Leia este arquivo primeiro ao abrir uma nova sessão.**
> Hub principal: [[00-Home]] | Última sessão: [[2026-12-22-Sessao-04]]

## Onde Paramos
- **Repositório unificado** em `site-paroquia-sf/`: frontend React+Vite+Tailwind na raiz (`src/`), API Fastify+Prisma+Supabase em `backend/`, e cérebro em `brain/`.
- Sessão 01 ([[2026-12-10-Sessao-01]]): [[Modulo-Horarios]], [[Modulo-Artigos]], [[Modulo-Padres]], [[Modulo-Igrejas]], **Painel Administrativo Único** (`/admin`) e unificação do repo.
- Sessão 02 ([[2026-12-15-Sessao-02]]): intenções presenciais (sem WhatsApp) + hardening completo de segurança ([[Modulo-Autenticacao]], `PUT /auth/senha`, modal **"Alterar senha"**).
- Sessão 03 ([[2026-12-16-Sessao-03]]): deploy full-Vercel (`vercel.json` na raiz para corrigir `404` em `/admin` e rotas SPA).
- Sessão 04 ([[2026-12-22-Sessao-04]]):
  - **Qualidade & manutenção zeradas**: ESLint 11→0 erros (sem `eslint-disable`), `dist/` removido do índice Git, `backend/prisma.config.ts` criado (zero aviso de depreciação), `npm run prisma:deploy` corrigido, `backend/.env.example` recriado, lockfiles íntegros (`npm ls --depth=0`).
  - **[[Modulo-Artigos]]**: `GET /artigos/admin/todos` paginado sem `conteudo` (com filtros/contadores + `GET /artigos/admin/:id` ao editar) e limpeza best-effort de capas órfãs no Supabase Storage (`backend/src/lib/storage.ts`).
  - **Testes automatizados**: `npm run test:api` (`node:test` + `app.inject()`, 13/13 passando).
  - **Supabase**: migrations `20261210180000_horarios_categorias_destaque` e `20261210233000_padres_e_igrejas` **aplicadas** (`Database schema is up to date!`).

## ⚠️ Pendências Manuais / Decisão
- **Auditoria de categorias (decidido)**: o 1 artigo legado no Supabase com `categoria = "Artigo"` era um artigo de teste e não necessariamente será mantido — `CATEGORIAS_ARTIGO` permanece inalterado ([[ADR-001-Categorias-Fixas-No-Codigo]]).
- **MCP Supabase**: configurado globalmente em `~/.gemini/config/mcp_config.json` (falta autenticar via OAuth no `/mcp`).
- **Vercel**: conferir `VITE_API_URL` no frontend e `FRONTEND_URL` no backend (`https://<url-do-front>.vercel.app`).
- **Segurança**: trocar a senha do admin em produção pelo modal **"Alterar senha"** em `/admin` (e limpar o repo antigo `api-paroquia-sf` caso ainda tenha `prisma/seed.js`).

## Decisões Críticas Vigentes (Não Quebrar)
- [[ADR-001-Categorias-Fixas-No-Codigo]] — categorias validadas no Zod, coluna segue VARCHAR.
- Erros sempre no formato `{ erro: string }` via `setErrorHandler` em `backend/src/app.ts` (`500` genérico em produção).
- `PUT /auth/senha` retorna `400` (e não `401`) para senha atual incorreta, evitando logout automático no frontend.
- Rotas registradas duas vezes: com prefixo `/api/...` e sem.

## Próximos Passos Imediatos
1. Autenticar o MCP do Supabase (`/mcp`) e concluir os itens manuais externos (Vercel + senha admin) ([[Backlog-e-Bugs]]).
2. Escolher próxima feature: Eventos, Pastorais/Comunidades ou Páginas/Documentos → [[Ideias-Futuras]].
