---
tipo: modulo
projeto: api-paroquia-sf
status: ativo
criado: 2026-12-10
atualizado: 2026-12-31
tags:
  - projeto/api-paroquia-sf
  - tipo/modulo
  - tipo/indice
---

# 🧩 Índice de Módulos e Features — API-Paroquia-SF

Hub: [[00-Home]] | Arquitetura: [[Visao-Geral]] | Contexto: [[00-Contexto-Ativo]]

## Módulos Registrados
- [[Modulo-Artigos]] — notícias/avisos/liturgia com estúdio de escrita, sanitização HTML (`sanitize-html` + `DOMPurify`), preview 1:1, busca, destaque, paginação admin e limpeza de capas órfãs.
- [[Modulo-Eventos]] — agenda paroquial (`/eventos`, `/eventos/:slug`, filtro `?de=&ate=`, vínculo opcional `Artigo.eventoId` e aba **Eventos** no `/admin`).
- [[Modulo-Horarios]] — horários semanais (carrossel na Home, página `/horarios` e importação do Google Agenda com suporte a `COUNT` e `BYDAY` ordinal mensal).
- [[Modulo-Padres]] — gerenciamento de párocos/sacerdotes (`/padres`, card na Home e limpeza de fotos órfãs no Storage).
- [[Modulo-Igrejas]] — gerenciamento das igrejas e capelas (cards da Home, `/matriz` reformulada, páginas `/igrejas/:slug` e limpeza de imagens órfãs no Storage).
- [[Modulo-Autenticacao]] — login normalizado, rate limit, `PUT /auth/senha` com revogação de JWT (`tokenVersion`), XSS/upload magic bytes, RLS nas 7 tabelas, `trustProxy` 1 hop e testes.

## Módulos de suporte (sem nota própria)
- **Upload / Storage** — `backend/src/routes/upload.routes.ts` (`POST /upload/imagem`, validação de magic bytes, `.rotate()` EXIF, limite 4 MB, WebP/GIF via sharp → Supabase Storage) e `backend/src/lib/storage.ts` (limpeza best-effort de imagens órfãs).
- **Ping/Saúde** — `backend/src/routes/ping.routes.ts` (`503` + rate limit), `/saude`, `/api/saude`.
- **Testes automatizados** — `backend/tests/` (`npm run test:api`, `node:test` + `app.inject()`, 21/21 em 6 suítes).

## Planejados
Ver [[Ideias-Futuras]]: Quick Wins da auditoria (Home Destaques/Eventos, UI `Artigo ↔ Evento`, horários unificados, botão `.ics`/WhatsApp), Calendário mensal, múltiplos editores PASCOM, OG dinâmico, Pastorais/Movimentos, Páginas Institucionais/Documentos PDF e Intenções/Contato.
