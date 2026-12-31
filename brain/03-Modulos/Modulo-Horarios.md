---
tipo: modulo
projeto: api-paroquia-sf
status: ativo
criado: 2026-12-10
atualizado: 2026-12-22
tags:
  - projeto/api-paroquia-sf
  - tipo/modulo
---

# 🕐 Módulo — Horários (Missas, Confissões, Secretaria)

Hub: [[00-Home]] | Índice: [[_Indice-Modulos]] | Arquitetura: [[Visao-Geral]] | Criado em: [[2026-12-10-Sessao-01]]

## Propósito
Horários **semanais recorrentes** exibidos na **Home** (carrossel horizontal dos 7 dias substituindo o iframe do Google Calendar) e na página dedicada `/horarios`, com gerenciamento completo na aba **Horários** do painel admin (`/admin`; a rota antiga `/admin/horarios` redireciona para `/admin`).

## Arquivos
### Backend (`backend/`)
- `backend/prisma/schema.prisma` → enum `TipoHorario` (`tipo_horario`) e model `Horario` (tabela `horarios`)
- `backend/prisma/migrations/20261210180000_horarios_categorias_destaque/migration.sql`
- `backend/src/schemas/horario.schema.ts` → Zod (`HH:MM`, `diaSemana` 0–6, `horaFim > horaInicio`, lote com `substituirExistentes`, leitura Google Agenda e filtros)
- `backend/src/utils/googleCalendarUrl.ts` → resolução segura de links/IDs/Base64 do Google Calendar para URL iCal `.ics` (anti-SSRF)
- `backend/src/routes/horarios.routes.ts` → rotas em `/api/horarios` e `/horarios`
- `backend/tests/horarios.test.ts`

### Frontend (`src/`)
- `src/types/horario.ts` → tipos, ícones, `LOCAIS_PAROQUIA` (12 comunidades + Secretaria), `HORARIOS_REFERENCIA_PAROQUIA` (sincronizado com os horários reais do Google Agenda oficial)
- `src/utils/googleCalendarParser.ts` → parser completo RFC 5545 (`.ics`) com expansão de `RRULE` (`WEEKLY`/`MONTHLY`/`DAILY`), respeito a `UNTIL`/`EXDATE`/`RECURRENCE-ID`, conversão de UTC para `America/Sao_Paulo` e classificação automática de `TipoHorario` + nome limpo das comunidades da paróquia
- `src/components/admin/ImportadorGoogleAgenda.tsx` → importador interativo do Google Agenda no `/admin` (link/ID/Base64 ou upload `.ics`, seletor de semana, detecção de duplicados, edição prévia de tipo/local e modo adicionar ou substituir)
- `src/api/horarios.ts` → cliente HTTP (`listarHorarios`, `listarTodosHorariosAdmin`, `criarHorario`, `criarHorariosEmLote`, `lerGoogleAgendaIcs`, `atualizarHorario`, `excluirHorario`)
- `src/components/HorariosSemanaCarousel.tsx` → **carrossel horizontal semanal na Home** (centraliza automaticamente em "Hoje", indica "Acontecendo agora" / "Próximo horário de hoje", pílulas rápidas `Dom..Sáb`, setas laterais e filtro por tipo)
- `src/pages/Horarios.tsx` → página pública completa com filtro por tipo, filtro por comunidade/local e botão "Ver apenas hoje"
- `src/components/admin/SecaoHorariosAdmin.tsx` → aba **Horários** dentro do `/admin` (multi-seleção de dias da semana, criação em lote, edição inline, sugestões de comunidades e importação em 1 clique)

## Rotas da API
| Método | Rota | Auth | Descrição |
|---|---|---|---|
| GET | `/horarios?tipo=&local=&diaSemana=&semanaCompleta=true` | — | Ativos agrupados por dia (`semanaCompleta=true` devolve sempre os 7 dias 0..6) |
| GET | `/horarios/admin/todos` | JWT | Lista completa (inclui inativos) |
| POST | `/horarios` | JWT | Cria um horário |
| POST | `/horarios/lote` | JWT | Cria até 80 horários em transação única (com `substituirExistentes` opcional) |
| POST | `/horarios/google-agenda/ler` | JWT | Busca pelo servidor o feed `.ics` de uma agenda pública do Google (sem CORS) |
| PUT | `/horarios/:id` | JWT | Edição parcial sem sobrescrever `ativo`; 404 se não existir |
| DELETE | `/horarios/:id` | JWT | Remove; 404 se não existir |

## Histórico
- **2026-12-22** ([[2026-12-22-Sessao-04]]): migration `20261210180000_horarios_categorias_destaque` aplicada no Supabase; corrigidos erros de ESLint (`react-hooks/set-state-in-effect`) em `HorariosSemanaCarousel.tsx`, `Horarios.tsx`, `ImportadorGoogleAgenda.tsx` e `SecaoHorariosAdmin.tsx`; criada suíte `backend/tests/horarios.test.ts`.

## Limitações conhecidas
- Não modela exceções pontuais de calendário (feriados, festa do padroeiro) — usar `observacao` ou o futuro módulo de Eventos ([[Ideias-Futuras]] item 3).
