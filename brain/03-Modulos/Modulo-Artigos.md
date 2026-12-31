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

# 📰 Módulo — Artigos (Notícias, Avisos, Liturgia...)

Hub: [[00-Home]] | Índice: [[_Indice-Modulos]] | Arquitetura: [[Visao-Geral]] | Decisão: [[ADR-001-Categorias-Fixas-No-Codigo]]

## Propósito
Publicação de conteúdo da paróquia com rascunho/publicado, slug amigável e imagem de capa (upload via `POST /upload/imagem`, comprimida para WebP no Supabase Storage).

## Arquivos
### Backend (`backend/`)
- `backend/prisma/schema.prisma` → model `Artigo` (tabela `artigos`)
- `backend/src/schemas/artigo.schema.ts` → `CATEGORIAS_ARTIGO`, `ROTULOS_CATEGORIAS`, schemas Zod (incluindo `listarArtigosAdminQuerySchema` e `listaArtigosAdminResponseSchema`)
- `backend/src/routes/articles.routes.ts`
- `backend/src/lib/storage.ts` → `extrairCaminhoStorage`, `removerImagemDoStorage` (limpeza best-effort de capas órfãs)
- `backend/src/utils/slugify.ts`
- `backend/tests/articles.test.ts` e `backend/tests/storage.test.ts`

### Frontend (`src/`)
- `src/types/artigo.ts` e `src/api/artigos.ts`
- `src/components/admin/SecaoArtigosAdmin.tsx` e `src/components/admin/EditorArtigo.tsx`
- `src/pages/Article.tsx` e `src/pages/ArticleDetail.tsx`
- `src/utils/estiloConteudoArtigo.ts`

## Categorias
`Noticias` (padrão), `Avisos`, `Liturgia`, `Pastorais`, `Eventos` — validadas na entrada (POST/PUT/filtro). Coluna segue `VARCHAR`; ver [[ADR-001-Categorias-Fixas-No-Codigo]].

## Rotas
| Método | Rota | Auth | Descrição |
|---|---|---|---|
| GET | `/artigos?pagina=&porPagina=&categoria=&busca=&destaque=true` | — | Publicados, paginados; `busca` em título+resumo (case-insensitive) |
| GET | `/artigos/categorias` | — | `[{ valor, rotulo }]` para menus/formulário |
| GET | `/artigos/:slug` | — | Artigo publicado |
| GET | `/artigos/admin/todos?pagina=&porPagina=&status=&categoria=&busca=` | JWT | Paginado sem `conteudo` + `resumo` (`total`, `publicados`, `rascunhos`, `destaques`) |
| GET | `/artigos/admin/:id` | JWT | Completo por id (usado ao abrir edição no painel) |
| POST | `/artigos` | JWT | Cria (`destaque` opcional) |
| PUT | `/artigos/:id` | JWT | Edição parcial; remove capa antiga no Storage ao substituir |
| DELETE | `/artigos/:id` | JWT | Remove (`404` se inexistente) e limpa capa órfã no Storage |

## Histórico
- **2026-12-22** ([[2026-12-22-Sessao-04]]):
  - `GET /artigos/admin/todos` paginado (`CAMPOS_LISTA_ADMIN`, sem `conteudo`), filtros (`status`, `categoria`, `busca`) e contadores `resumo`.
  - Frontend (`SecaoArtigosAdmin.tsx` + `src/api/artigos.ts`) atualizado com paginação, debounce na busca e carregamento sob demanda via `GET /artigos/admin/:id`.
  - Limpeza automática (best-effort) de imagens de capa órfãs no Supabase Storage em `PUT /:id` e `DELETE /:id` (`backend/src/lib/storage.ts`).
  - Auditoria no Supabase detectou **1 artigo legado** com `categoria = "Artigo"` (fora da lista fixa).
- **2026-12-10** ([[2026-12-10-Sessao-01]]):
  - Categorias fixas, filtros `categoria`/`busca`/`destaque`, campo `destaque`, rota `/categorias`, índice em `categoria`, schema de PUT sem defaults.
  - **Reformulação completa de UX do Estúdio de Artigos** (`SecaoArtigosAdmin.tsx` + `EditorArtigo.tsx` + `estiloConteudoArtigo.ts`): layout em 2 colunas (escrita + barra lateral), alternador **Escrever ↔ Pré-visualizar** (mostra card da listagem + artigo completo 1:1 com `ArticleDetail.tsx`), botões separados **Salvar Rascunho** vs **Publicar Agora**, auto-save local no `localStorage` com recuperação, capa com Drag & Drop, geração automática de resumo em 1 clique, prévia do slug, atalho `Ctrl+S`, toolbar sticky com ícones FontAwesome, re-render imediato no TipTap v3 (`shouldRerenderOnTransaction: true`), colar/arrastar imagens direto no corpo do texto, modo tela cheia e contagem de palavras/tempo de leitura. Corrigida também a renderização de listas/citações/H3 em `ArticleDetail.tsx`.

## Pendências
- Decidir o mapeamento do 1 artigo legado com `categoria = "Artigo"` no banco → [[Backlog-e-Bugs]].
