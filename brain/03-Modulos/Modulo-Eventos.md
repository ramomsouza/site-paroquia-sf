---
tipo: modulo
projeto: api-paroquia-sf
status: ativo
criado: 2026-12-31
atualizado: 2026-12-31
tags:
  - projeto/api-paroquia-sf
  - tipo/modulo
  - eventos
---

# 📅 Módulo de Eventos e Agenda Paroquial

Hub: [[00-Home]] | Índice: [[_Indice-Modulos]] | Sessão: [[2026-12-31-Sessao-05]]

## Objetivo
Gerenciar festas do padroeiro, retiros, quermesses, encontros de catequese e demais celebrações especiais com data/hora de início e término, local, imagem de capa e vínculo opcional com artigos ([[Modulo-Artigos]]).

## Banco de Dados (`backend/prisma/schema.prisma`)
- `model Evento` (tabela `eventos`): `id`, `titulo`, `slug` (único), `descricao`, `inicio`, `fim?`, `local?`, `imagemCapa?`, `publicado`, `criadoEm`, `atualizadoEm`.
- `Artigo.eventoId?` (`evento_id`, `onDelete: SetNull`) liga artigos a um evento.
- Migration aplicada no Supabase: `20261231131500_eventos`.

## Endpoints (`backend/src/routes/eventos.routes.ts`)
Registrados em `/api/eventos` e `/eventos`:
- **Públicos**
  - `GET /` — lista eventos publicados ordenados por `inicio ASC`. Suporta `?de=<data>&ate=<data>` (inclui eventos em andamento em `de`).
  - `GET /:slug` — detalhe do evento publicado + `artigos` publicados vinculados.
- **Admin (`onRequest: [app.authenticate]`)**
  - `GET /admin/todos` — lista completa (publicados e rascunhos).
  - `GET /admin/:id` — busca por ID (`404` se não existir).
  - `POST /` — cria evento com deduplicação de slug e validação `fim >= inicio`.
  - `PUT /:id` — edição parcial validando `fim >= inicio` contra valores salvos; remove capa antiga no Supabase Storage (best-effort via `backend/src/lib/storage.ts`).
  - `DELETE /:id` — remove evento (`404` se não existir) e limpa capa órfã no Storage.

## Frontend
- **Tipos / API**: `src/types/evento.ts`, `src/api/eventos.ts` (e `eventoId?` em `src/types/artigo.ts`).
- **Páginas públicas**:
  - `/eventos` (`src/pages/Eventos.tsx`) — agenda com alternância **Próximos eventos** / **Todos**.
  - `/eventos/:slug` (`src/pages/EventoDetalhe.tsx`) — detalhe completo + notícias relacionadas.
  - Link **Eventos** adicionado em `src/components/Header.tsx` (desktop e mobile).
- **Painel Admin**: nova aba **Eventos** (`src/components/admin/SecaoEventosAdmin.tsx`) integrada em `src/pages/admin/PainelAdmin.tsx` (card de resumo + rota `/admin/eventos` → `/admin?aba=eventos`).

## Testes
- `backend/tests/eventos.test.ts` (3 testes cobrindo validação `fim >= inicio`, autenticação, filtro `?de=&ate=`, artigos vinculados, limpeza de capa órfã e `404`).
