---
tipo: adr
projeto: api-paroquia-sf
status: aceita
criado: 2026-12-10
atualizado: 2026-12-10
tags:
  - projeto/api-paroquia-sf
  - tipo/adr
---

# ADR-001: Categorias de artigo fixas no código (coluna VARCHAR)

Hub: [[00-Home]] | Arquitetura: [[Visao-Geral]] | Módulo: [[Modulo-Artigos]] | Sessão: [[2026-12-10-Sessao-01]]

## Contexto
`Artigo.categoria` era texto livre (`VARCHAR(100)`, default `'Noticias'`), permitindo variações como "Avisos"/"avisos"/"Notícias" e impossibilitando filtros confiáveis. Pode haver artigos em produção com valores arbitrários.

## Opções Consideradas
1. **Enum no Postgres** — integridade no banco; porém a migration falharia (ou exigiria normalização manual) se existir algum valor fora da lista, e adicionar categoria exige migration.
2. **Tabela `categorias` com FK** — flexível (admin cria categorias), mas aumenta escopo agora.
3. **Lista fixa no código (Zod) + coluna VARCHAR** — validação na entrada, migration trivial, sem risco com dados legados.

## Decisão
Opção 3: `CATEGORIAS_ARTIGO` em `src/schemas/artigo.schema.ts`. Entrada (POST/PUT/`?categoria=`) validada com `z.enum`; resposta continua `z.string()` para não quebrar artigos antigos. `GET /artigos/categorias` expõe valor + rótulo acentuado.

## Consequências
- **Positivas**: deploy seguro, filtro confiável para novos artigos, frontend obtém a lista pela API.
- **Trade-offs**: nova categoria = mudança de código + deploy; artigos legados com grafia diferente não aparecem no filtro até serem editados. Se o admin precisar gerenciar categorias, migrar para a opção 2.
