---
tipo: pendencias
projeto: api-paroquia-sf
status: ativo
criado: 2026-12-10
atualizado: 2026-12-15
tags:
  - projeto/api-paroquia-sf
  - tipo/pendencias
---

# 📋 Backlog, Pendências e Bugs — API-Paroquia-SF

Hub: [[00-Home]] | Contexto: [[00-Contexto-Ativo]] | Roadmap: [[Ideias-Futuras]]

## 🔥 Prioridade Alta / Próximos Passos
- [ ] Aplicar migrations pendentes no Supabase (`npm run prisma:deploy`: `20261210180000_horarios_categorias_destaque` e `20261210233000_padres_e_igrejas`) — [[Modulo-Horarios]], [[Modulo-Artigos]], [[Modulo-Padres]], [[Modulo-Igrejas]]
- [ ] Configurar `FRONTEND_URL` na Vercel (origem do site em produção) antes/junto do deploy da API — [[Modulo-Autenticacao]]
- [ ] Trocar a senha do admin em produção (via modal **"Alterar senha"** em `/admin`) e, se o repo antigo `api-paroquia-sf` ainda existir com `prisma/seed.js`, limpar seu histórico — [[Modulo-Autenticacao]]

## 🐛 Bugs Conhecidos
- [ ] Artigos antigos com categoria fora da lista fixa não aparecem no filtro `?categoria=` ([[ADR-001-Categorias-Fixas-No-Codigo]]) — conferir no banco: `SELECT DISTINCT categoria FROM artigos;`
- [ ] `npm run lint` possui 11 erros pré-existentes (`react-hooks/set-state-in-effect` e `react-refresh/only-export-components`) em arquivos anteriores à [[2026-12-15-Sessao-02]].

## 🛠️ Dívidas Técnicas e Melhorias Futuras
- [ ] `package-lock.json` fora de sincronia → `npm install` e commitar
- [ ] `dist/` versionado apesar do `.gitignore`
- [ ] `GET /artigos/admin/todos` sem paginação
- [ ] Prisma avisa que `package.json#prisma` será removido no Prisma 7 → migrar para `prisma.config.ts`
- Demais itens detalhados em [[Ideias-Futuras]]

## ✅ Concluídos Recentemente
- [x] Remoção do envio de intenções via WhatsApp (`/intencoes` reformulada para orientação presencial + ajustes em `Home`, `Contacts`, `Services`) — [[2026-12-15-Sessao-02]]
- [x] Hardening completo de segurança ([[Modulo-Autenticacao]] / [[Ideias-Futuras]] item 7): `prisma/seed.ts` por env, `.gitignore` liberando `seed.ts`, `backend/.env.example`, CORS restrito a `FRONTEND_URL`, `@fastify/rate-limit` no login/troca de senha, `setErrorHandler` seguro (`P2025`→`404`, `P2002`→`409`, `500` genérico em produção), `api/index.ts` sem `stack` em produção, `PUT /auth/senha` e modal no `/admin`.
- [x] Inicializar o cérebro do projeto ([[2026-12-10-Sessao-01]])
- [x] Módulo de horários ([[Modulo-Horarios]])
- [x] Categorias fixas, busca, filtro e destaque ([[Modulo-Artigos]])
- [x] Validação devolvendo 500 em rotas com schema 400 → error handler global
- [x] Corrigir módulos corrompidos no frontend (`site-paroquia-sf`) e conectar artigos + horários à API ([[2026-12-10-Sessao-01]])
