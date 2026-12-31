---
tipo: modulo
projeto: api-paroquia-sf
status: ativo
criado: 2026-12-10
atualizado: 2026-12-22
tags:
  - projeto/api-paroquia-sf
  - tipo/modulo
  - tipo/indice
---

# 🧩 Índice de Módulos e Features — API-Paroquia-SF

Hub: [[00-Home]] | Arquitetura: [[Visao-Geral]] | Contexto: [[00-Contexto-Ativo]]

## Módulos Registrados
- [[Modulo-Artigos]] — notícias/avisos/liturgia com estúdio de escrita, preview 1:1, busca, destaque, paginação admin e limpeza de capas órfãs.
- [[Modulo-Horarios]] — horários semanais (carrossel na Home, página `/horarios` e importação do Google Agenda).
- [[Modulo-Padres]] — gerenciamento de párocos/sacerdotes (`/padres` e card na Home).
- [[Modulo-Igrejas]] — gerenciamento das igrejas e capelas (cards da Home e páginas `/igrejas/:slug`).
- [[Modulo-Autenticacao]] — login, rate limit, `PUT /auth/senha`, modal de troca de senha, `useAuth.ts`, CORS restrito, error handler seguro, `prisma/seed.ts` e testes.

## Módulos de suporte (sem nota própria)
- **Upload / Storage** — `backend/src/routes/upload.routes.ts` (`POST /upload/imagem`, WebP via sharp → Supabase Storage) e `backend/src/lib/storage.ts` (limpeza best-effort de capas órfãs).
- **Ping/Saúde** — `backend/src/routes/ping.routes.ts`, `/saude`, `/api/saude`.
- **Testes automatizados** — `backend/tests/` (`npm run test:api`, `node:test` + `app.inject()`).

## Planejados
Ver [[Ideias-Futuras]]: Eventos, Pastorais/Movimentos, Páginas Institucionais/Documentos PDF e Intenções de Missa/Contato (Comunidades/Capelas já existe em [[Modulo-Igrejas]] e Clero em [[Modulo-Padres]]).
