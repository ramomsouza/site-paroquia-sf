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

# 👨‍🦳 Módulo — Padres e Párocos

Hub: [[00-Home]] | Índice: [[_Indice-Modulos]] | Arquitetura: [[Visao-Geral]] | Criado em: [[2026-12-10-Sessao-01]]

## Propósito
Gerenciar a lista de párocos/sacerdotes exibida em `/padres` e destacar automaticamente o **Pároco Atual** (`parocoAtual = true`) na seção *"Liderança Espiritual"* da **Home**.

## Arquivos
- `backend/prisma/schema.prisma` → model `Padre` (tabela `padres`)
- `backend/prisma/migrations/20261210233000_padres_e_igrejas/migration.sql`
- `backend/src/schemas/padre.schema.ts` e `backend/src/routes/padres.routes.ts` (`/api/padres` e `/padres`)
- `src/types/padre.ts` (`PADRES_REFERENCIA`), `src/api/padres.ts`
- `src/components/admin/SecaoPadresAdmin.tsx` → aba **Padres** dentro do `/admin`
- `src/pages/Padres.tsx` e `src/pages/Home.tsx`

## Regra de Negócio
- Ao criar ou editar um padre com `parocoAtual: true`, a API desmarca automaticamente `parocoAtual` nos demais registros dentro da mesma transação Prisma, garantindo um único pároco atual em destaque na Home.

## Histórico
- **2026-12-22** ([[2026-12-22-Sessao-04]]): migration `20261210233000_padres_e_igrejas` aplicada no Supabase e erro de ESLint corrigido em `src/components/admin/SecaoPadresAdmin.tsx`.
