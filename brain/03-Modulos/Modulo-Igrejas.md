---
tipo: modulo
projeto: api-paroquia-sf
status: ativo
criado: 2026-12-10
atualizado: 2026-12-31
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

## Pendências de Conteúdo (Capelas)
> *Observação (2026-12-31)*: não é necessário preencher o campo `historia` das capelas. Tabela `igrejas` no Supabase ainda está vazia (site usa `IGREJAS_REFERENCIA`).

- **Horário de missa** (`"Verificar na Agenda Semanal"`): Cristo Rei, Santo Amaro, N. Sra. de Fátima, Santa Rita de Cássia, N. Sra. Aparecida, N. Sra. do Rosário e Santa Ana.
- **Mapa embutido (`mapaEmbedUrl`) + Distância do Santuário**: Santa Rita de Cássia, N. Sra. Aparecida e Santa Ana.
- **Foto de capa provisória (`temp.png`)**: Capela Santa Ana (falta foto da fachada).
- **Endereço detalhado (rua/número)**: N. Sra. de Fátima, Santa Rita de Cássia, N. Sra. Aparecida e Santa Ana (hoje apenas bairro/localidade).
- **Foto do interior na galeria**: Cristo Rei, Santa Rita de Cássia, N. Sra. Aparecida e Santa Ana.

## Histórico
- **2026-12-31** ([[2026-12-31-Sessao-05]]): `Matriz.tsx` reformulada no padrão atual (Hero, linha do tempo, texto justificado, cards no final, oração e atalhos); card na Home renomeado para `"Igreja Matriz de São Fidélis"`.
- **2026-12-22** ([[2026-12-22-Sessao-04]]): migration `20261210233000_padres_e_igrejas` aplicada no Supabase e erros de ESLint corrigidos em `src/components/admin/SecaoIgrejasAdmin.tsx` e `src/pages/IgrejaDetalhe.tsx`.
