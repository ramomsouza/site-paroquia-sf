---
tipo: pendencias
projeto: api-paroquia-sf
status: ativo
criado: 2026-12-10
atualizado: 2026-12-22
tags:
  - projeto/api-paroquia-sf
  - tipo/pendencias
---

# 📋 Backlog, Pendências e Bugs — API-Paroquia-SF

Hub: [[00-Home]] | Contexto: [[00-Contexto-Ativo]] | Roadmap: [[Ideias-Futuras]]

## 🔥 Prioridade Alta / Próximos Passos (Ações Manuais Externas)
- [ ] Configurar `FRONTEND_URL` na Vercel (origem do site em produção) antes/junto do deploy da API — [[Modulo-Autenticacao]]
- [ ] Trocar a senha do admin em produção (via modal **"Alterar senha"** em `/admin`) e, se o repo antigo `api-paroquia-sf` ainda existir com `prisma/seed.js`, limpar seu histórico — [[Modulo-Autenticacao]]
- [x] Revisar, commitar e dar `git push` das alterações da [[2026-12-22-Sessao-04]] (incluindo a remoção de `dist/` do índice Git)
- [ ] Autenticar o MCP do Supabase (`/mcp`) via OAuth (já configurado em `~/.gemini/config/mcp_config.json`)

## 🐛 Bugs Conhecidos
- Nenhum bug crítico aberto no momento. (O 1 artigo legado com `categoria = "Artigo"` era apenas de teste e pode ser excluído depois quando o MCP do Supabase estiver autenticado; `CATEGORIAS_ARTIGO` permanece inalterado conforme [[ADR-001-Categorias-Fixas-No-Codigo]].)

## 🛠️ Dívidas Técnicas e Melhorias Futuras
- Demais itens de robustez (Swagger/OpenAPI) e features de roadmap detalhados em [[Ideias-Futuras]]

## ✅ Concluídos Recentemente
- [x] Aplicar migrations pendentes no Supabase (`20261210180000_horarios_categorias_destaque` e `20261210233000_padres_e_igrejas`) e corrigir script `npm run prisma:deploy` — [[2026-12-22-Sessao-04]]
- [x] Corrigir todos os 11 erros de ESLint no frontend (`react-refresh/only-export-components` e `react-hooks/set-state-in-effect`) sem `eslint-disable` — [[2026-12-22-Sessao-04]]
- [x] Paginar `GET /artigos/admin/todos` (sem `conteudo`, com filtros/contadores) e limpar capas órfãs no Supabase Storage em `PUT`/`DELETE` — [[Modulo-Artigos]], [[2026-12-22-Sessao-04]]
- [x] Migrar Prisma para `backend/prisma.config.ts` (removendo aviso de `package.json#prisma`), recriar `backend/.env.example`, remover `dist/` do rastreamento do Git e conferir lockfiles (`npm ls --depth=0` limpo na raiz e em `backend/`) — [[2026-12-22-Sessao-04]]
- [x] Criar suíte de testes automatizados do backend com `app.inject()` + `node:test` (`npm run test:api`, 13/13 passando) — [[2026-12-22-Sessao-04]]
- [x] Remoção do envio de intenções via WhatsApp (`/intencoes` reformulada para orientação presencial + ajustes em `Home`, `Contacts`, `Services`) — [[2026-12-15-Sessao-02]]
- [x] Hardening completo de segurança ([[Modulo-Autenticacao]] / [[Ideias-Futuras]] item 7): `prisma/seed.ts` por env, `.gitignore` liberando `seed.ts`, `backend/.env.example`, CORS restrito a `FRONTEND_URL`, `@fastify/rate-limit` no login/troca de senha, `setErrorHandler` seguro (`P2025`→`404`, `P2002`→`409`, `500` genérico em produção), `api/index.ts` sem `stack` em produção, `PUT /auth/senha` e modal no `/admin`.
- [x] Inicializar o cérebro do projeto ([[2026-12-10-Sessao-01]])
- [x] Módulo de horários ([[Modulo-Horarios]])
- [x] Categorias fixas, busca, filtro e destaque ([[Modulo-Artigos]])
- [x] Validação devolvendo 500 em rotas com schema 400 → error handler global
- [x] Corrigir módulos corrompidos no frontend (`site-paroquia-sf`) e conectar artigos + horários à API ([[2026-12-10-Sessao-01]])
