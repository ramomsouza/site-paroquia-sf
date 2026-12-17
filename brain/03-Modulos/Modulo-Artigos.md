---
tipo: modulo
projeto: api-paroquia-sf
status: ativo
criado: 2026-12-10
atualizado: 2026-12-10
tags:
  - projeto/api-paroquia-sf
  - tipo/modulo
---

# 📰 Módulo — Artigos (Notícias, Avisos, Liturgia...)

Hub: [[00-Home]] | Índice: [[_Indice-Modulos]] | Arquitetura: [[Visao-Geral]] | Decisão: [[ADR-001-Categorias-Fixas-No-Codigo]]

## Propósito
Publicação de conteúdo da paróquia com rascunho/publicado, slug amigável e imagem de capa (upload via `POST /upload/imagem`, comprimida para WebP no Supabase Storage).

## Arquivos
- `prisma/schema.prisma` → model `Artigo` (tabela `artigos`)
- `src/schemas/artigo.schema.ts` → `CATEGORIAS_ARTIGO`, `ROTULOS_CATEGORIAS`, schemas Zod
- `src/routes/articles.routes.ts`
- `src/utils/slugify.ts`

## Categorias
`Noticias` (padrão), `Avisos`, `Liturgia`, `Pastorais`, `Eventos` — validadas na entrada (POST/PUT/filtro). Coluna segue `VARCHAR`; ver [[ADR-001-Categorias-Fixas-No-Codigo]].

## Rotas
| Método | Rota | Auth | Descrição |
|---|---|---|---|
| GET | `/artigos?pagina=&porPagina=&categoria=&busca=&destaque=true` | — | Publicados, paginados; `busca` em título+resumo (case-insensitive) |
| GET | `/artigos/categorias` | — | `[{ valor, rotulo }]` para menus/formulário |
| GET | `/artigos/:slug` | — | Artigo publicado |
| GET | `/artigos/admin/todos` | JWT | Todos (inclui rascunhos) — ⚠️ sem paginação |
| GET | `/artigos/admin/:id` | JWT | Por id |
| POST | `/artigos` | JWT | Cria (`destaque` opcional) |
| PUT | `/artigos/:id` | JWT | Edição parcial |
| DELETE | `/artigos/:id` | JWT | Remove |

## Histórico
- **2026-12-10** ([[2026-12-10-Sessao-01]]):
  - Categorias fixas, filtros `categoria`/`busca`/`destaque`, campo `destaque`, rota `/categorias`, índice em `categoria`, schema de PUT sem defaults.
  - **Reformulação completa de UX do Estúdio de Artigos** (`SecaoArtigosAdmin.tsx` + `EditorArtigo.tsx` + `estiloConteudoArtigo.ts`): layout em 2 colunas (escrita + barra lateral), alternador **Escrever ↔ Pré-visualizar** (mostra card da listagem + artigo completo 1:1 com `ArticleDetail.tsx`), botões separados **Salvar Rascunho** vs **Publicar Agora**, auto-save local no `localStorage` com recuperação, capa com Drag & Drop, geração automática de resumo em 1 clique, prévia do slug, atalho `Ctrl+S`, toolbar sticky com ícones FontAwesome, re-render imediato no TipTap v3 (`shouldRerenderOnTransaction: true`), colar/arrastar imagens direto no corpo do texto, modo tela cheia e contagem de palavras/tempo de leitura. Corrigida também a renderização de listas/citações/H3 em `ArticleDetail.tsx`.

## Pendências
- 404 em PUT/DELETE de id inexistente e paginação do admin → [[Ideias-Futuras]] (item 8).
