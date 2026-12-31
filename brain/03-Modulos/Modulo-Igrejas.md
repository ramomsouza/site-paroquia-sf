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

# ⛪ Módulo — Igrejas e Capelas

Hub: [[00-Home]] | Índice: [[_Indice-Modulos]] | Arquitetura: [[Visao-Geral]] | Criado em: [[2026-12-10-Sessao-01]]

## Propósito
Gerenciar os cards de **"Nossas Igrejas"** na **Home** e as páginas individuais de cada comunidade/capela (`/igrejas/:slug` + rotas antigas `/capela-...`).

## Arquivos
- `backend/prisma/schema.prisma` → model `Igreja` (tabela `igrejas`, com `galeria String[]`)
- `backend/prisma/migrations/20261210233000_padres_e_igrejas/migration.sql`
- `backend/src/schemas/igreja.schema.ts` (normaliza `<iframe src="...">` do Google Maps extraindo a URL `embed` segura)
- `backend/src/routes/igrejas.routes.ts` (`/api/igrejas` e `/igrejas`, incluindo `POST /lote` com `upsert` por `slug`)
- `src/types/igreja.ts` (`IGREJAS_REFERENCIA` com as 12 comunidades originais), `src/api/igrejas.ts`
- `src/components/admin/SecaoIgrejasAdmin.tsx` → aba **Igrejas e Capelas** dentro do `/admin`
- `src/pages/IgrejaDetalhe.tsx`, `src/pages/Home.tsx`, `src/routes.tsx`

## Histórico
- **2026-12-22** ([[2026-12-22-Sessao-04]]): migration `20261210233000_padres_e_igrejas` aplicada no Supabase e erros de ESLint corrigidos em `src/components/admin/SecaoIgrejasAdmin.tsx` e `src/pages/IgrejaDetalhe.tsx`.
