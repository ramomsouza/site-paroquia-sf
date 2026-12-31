---
tipo: contexto
projeto: api-paroquia-sf
status: ativo
criado: 2026-12-10
atualizado: 2026-12-31
tags:
  - projeto/api-paroquia-sf
  - tipo/contexto
---

# ⚡ Contexto Ativo — API-Paroquia-SF

> **Leia este arquivo primeiro ao abrir uma nova sessão.**
> Hub principal: [[00-Home]] | Última sessão: [[2026-12-31-Sessao-05]]

## Onde Paramos
- **Repositório unificado** em `site-paroquia-sf/`: frontend React+Vite+Tailwind na raiz (`src/`), API Fastify+Prisma+Supabase em `backend/`, e cérebro em `brain/`.
- Sessão 01 ([[2026-12-10-Sessao-01]]): [[Modulo-Horarios]], [[Modulo-Artigos]], [[Modulo-Padres]], [[Modulo-Igrejas]], **Painel Administrativo Único** (`/admin`) e unificação do repo.
- Sessão 02 ([[2026-12-15-Sessao-02]]): intenções presenciais (sem WhatsApp) + hardening completo de segurança ([[Modulo-Autenticacao]], `PUT /auth/senha`, modal **"Alterar senha"**).
- Sessão 03 ([[2026-12-16-Sessao-03]]): deploy full-Vercel (`vercel.json` na raiz para corrigir `404` em `/admin` e rotas SPA).
- Sessão 04 ([[2026-12-22-Sessao-04]]):
  - **Qualidade & manutenção zeradas**: ESLint 11→0 erros, `dist/` removido do índice Git, `backend/prisma.config.ts`, `backend/.env.example`, testes `npm run test:api` (13/13) e migrations aplicadas.
- Sessão 05 ([[2026-12-31-Sessao-05]]):
  - **Deploy & MCPs**: MCPs Supabase e Vercel conectados; `site-paroquia-sf` e `api-paroquia-sf` corrigidos e `READY` na Vercel.
  - **[[Modulo-Eventos]] (Ideia 3)**: `model Evento` + `Artigo.eventoId?`, migration `20261231131500_eventos`, API `/api/eventos`, páginas `/eventos` e `/eventos/:slug` e aba **Eventos** no `/admin`.
  - **[[Modulo-Igrejas]]**: `Matriz.tsx` reformulada no padrão atual e card renomeado para `"Igreja Matriz de São Fidélis"`.
  - **Hardening & Bugs (Tópicos 1 e 2 da auditoria)**: XSS sanitizado (`sanitize-html` + `DOMPurify`), upload com magic bytes + `.rotate()` + limite 4 MB, migration `20261231140000_seguranca_rls_e_indices` aplicada (RLS nas 7 tabelas, `token_version` para revogação de JWT, índices ajustados), `api/index.ts`, correções em todas as rotas/schemas/testes (`21/21`), `AuthContext`, `Header`, `index.css`, `EditorArtigo`, abas do `/admin` e `googleCalendarParser`.

## ⚠️ Pendências Manuais / Decisão
- **Vercel (`site-paroquia-sf` e `api-paroquia-sf`)**: confirmar que os deploys em produção foram atualizados após o push da [[2026-12-31-Sessao-05]] e que **Settings → Git** de `api-paroquia-sf` aponta para `ramomsouza/site-paroquia-sf` para auto-deploy dos próximos pushes.
- **Ambiente local**: `.env` na raiz (ignorado pelo Git) está apontando para `http://127.0.0.1:3333/api` para testes locais com `npm run dev:api`.

## Decisões Críticas Vigentes (Não Quebrar)
- [[ADR-001-Categorias-Fixas-No-Codigo]] — categorias validadas no Zod, coluna segue VARCHAR.
- Erros sempre no formato `{ erro: string }` via `setErrorHandler` em `backend/src/app.ts` (`P2025`→`404`, `P2002`→`409`, `P2003`/`P2000`→`400`, `500` genérico em produção).
- `PUT /auth/senha` retorna `400` (e não `401`) para senha atual incorreta (evitando logout acidental) e incrementa `admin.tokenVersion` (revogando JWTs antigos).
- HTML de `artigos.conteudo` é sempre sanitizado no backend (`sanitize-html`) e no frontend (`DOMPurify`); uploads exigem magic bytes reais + limite de **4 MB** (Vercel).
- Rotas registradas duas vezes: com prefixo `/api/...` e sem.
- Todas as tabelas `public` do Supabase mantêm **RLS ativado** (`rowsecurity = true`).
- Capelas: não é necessário preencher o campo `historia` das capelas (ver pendências de conteúdo em [[Modulo-Igrejas]]).

## Próximos Passos Imediatos
1. **Validar deploys na Vercel** (`site-paroquia-sf` e `api-paroquia-sf`) após o push da [[2026-12-31-Sessao-05]] e confirmar auto-deploy de `api-paroquia-sf` em **Settings → Git**.
2. **Tópico 3 da auditoria (Performance, SEO & Faxina)** — otimizar os ~50 MB de imagens para WebP, aplicar `React.lazy` no bundle (955 kB), remover código morto (11 páginas antigas em `churchs/`, 20 imagens órfãs de 46,7 MB, `Cards.tsx`, `netlify.toml`, `gh-pages`) e corrigir `index.html`/SEO ([[Backlog-e-Bugs]]).
3. **Quick Wins & Novas Features** — Destaques + Próximos Eventos na Home, seletor `Artigo ↔ Evento` + categoria no `/admin`, horários unificados via API, botão Calendário `.ics`/WhatsApp ou próximo módulo do roadmap → [[Ideias-Futuras]].
