---
tipo: pendencias
projeto: api-paroquia-sf
status: ativo
criado: 2026-12-10
atualizado: 2026-12-22
tags:
  - projeto/api-paroquia-sf
  - tipo/pendencias
  - ideias
---

# 💡 Ideias Futuras — Roadmap de Features

Hub: [[00-Home]] | Contexto: [[00-Contexto-Ativo]] | Backlog: [[Backlog-e-Bugs]] | Arquitetura: [[Visao-Geral]]

> Recomendações levantadas na análise de 2026-12-10 ([[2026-12-10-Sessao-01]]).
> Os itens **1 (Horários)**, **2 (Categorias/filtro/busca/destaque)**, **7 (Segurança)** e quase todo o **8 (Robustez)** já foram implementados, além de **Comunidades/Capelas** ([[Modulo-Igrejas]]) e **Clero** ([[Modulo-Padres]]).
> Abaixo está o que ficou guardado para o futuro, por ordem sugerida de prioridade.

---

## 🛡️ 7. Segurança (implementado na [[2026-12-15-Sessao-02]])
**Complexidade:** Baixa

- [x] **Senha do admin versionada**: criado `backend/prisma/seed.ts` lendo `SEED_ADMIN_EMAIL`, `SEED_ADMIN_SENHA` e `SEED_ADMIN_NOME` (sem credenciais hardcoded; `seed.js` não existe neste repositório unificado). **Pendente manual**: trocar a senha atual em produção (via modal "Alterar senha" no `/admin`) e limpar o histórico do repo antigo `api-paroquia-sf` caso ainda exista.
- [x] Criar o `backend/prisma/seed.ts` que o `package.json` referencia (`"seed": "tsx prisma/seed.ts"`) e remover `seed.ts` do `backend/.gitignore`.
- [x] Erros 500 devolvem a mensagem interna do Prisma ao cliente — `setErrorHandler` em `backend/src/app.ts` agora traduz `P2025` → `404`, `P2002` → `409` e responde `{ erro: 'Erro interno' }` em produção.
- [x] **CORS**: restrito a `env.FRONTEND_URL` (lista separada por vírgula via `obterOrigensPermitidas`). **Pendente manual**: configurar `FRONTEND_URL` na Vercel antes/junto do deploy.
- [x] **Stack trace exposto**: `backend/api/index.ts` oculta `mensagem` e `stack` quando `NODE_ENV === 'production'`.
- [x] **Rate limit no login**: `@fastify/rate-limit` aplicado em `POST /auth/login` (5 tentativas/min por IP) e `PUT /auth/senha` (10 tentativas/min por IP), com `trustProxy: true`.
- [x] Rota `PUT /auth/senha` (autenticada) + botão/modal **"Alterar senha"** no Painel Admin (`/admin`).

---

## 📅 3. Agenda e Eventos Paroquiais
**Complexidade:** Média

- **Problema**: festas do padroeiro, retiros, quermesses, encontros de catequese têm data/local — não se encaixam como artigo.
- **Como funciona**: model `Evento` (titulo, slug, descricao, inicio, fim, local, imagemCapa, publicado, pastoralId?). Rota pública `GET /eventos?de=&ate=` para calendário e `GET /eventos/:slug`; CRUD admin no mesmo padrão de `articleRoutes`.
- **Onde mexer**: `prisma/schema.prisma`, novo `src/schemas/evento.schema.ts`, `src/routes/eventos.routes.ts`, registrar em `src/app.ts`. Reaproveita `POST /upload/imagem`.
- **Ligação**: artigos com categoria `Eventos` podem apontar para um evento (campo `eventoId?` em `Artigo`).

---

## 👥 4. Pastorais e Movimentos (Comunidades/Capelas já implementado)
**Complexidade:** Média

- **Status**: Comunidades/Capelas já foi implementado em [[Modulo-Igrejas]] (`model Igreja`, `backend/src/routes/igrejas.routes.ts`). Resta o cadastro de grupos/pastorais.
- **Como funciona**:
  - model `Pastoral` (nome, slug, descricao, coordenador, contato/WhatsApp, diaReuniao, imagem, ativo).
  - Relacionar com [[Modulo-Horarios]]: trocar `Horario.local` (texto livre) por `igrejaId?` opcional, mantendo `local` como fallback.
- **Onde mexer**: novo model + rota `pastorais.routes.ts`.

---

## 📄 5. Páginas Institucionais e Documentos (PDF)
**Complexidade:** Média

- **Problema**: não há onde guardar História da Paróquia, orientações de Sacramentos (batismo, casamento, crisma), Dízimo, boletim mensal e documentos para download (Clero já possui módulo dedicado em [[Modulo-Padres]]).
- **Como funciona**:
  - model `Pagina` (slug único e fixo — `historia`, `sacramentos`, `dizimo`… —, titulo, conteudo em HTML/Markdown, atualizadoEm). `GET /paginas/:slug` público, `PUT /paginas/:slug` admin (upsert).
  - model `Documento` (titulo, descricao, tipo: Boletim/Formulario/Outro, url, publicadoEm).
  - Estender `src/routes/upload.routes.ts`: nova rota `POST /upload/documento` aceitando `application/pdf` (sem passar pelo `sharp`), limite ~10MB, bucket próprio (`SUPABASE_DOCS_BUCKET`).

---

## 🙏 6. Intenções de Missa e Contato com a Secretaria
**Complexidade:** Média

- **Problema**: é uma ação concreta que o fiel faz pelo site; hoje a API não recebe nenhum dado público.
- **Como funciona**:
  - `POST /intencoes` público: nome, tipo (Ação de graças, Falecido, Saúde, Outro), intenção (texto), data desejada, telefone opcional.
  - Status `PENDENTE | ATENDIDA | RECUSADA`; admin lista com filtro por data/status e marca como atendida (`PATCH /intencoes/:id`).
  - Variante: `POST /contato` (mensagem para a secretaria) com o mesmo padrão.
  - **Obrigatório**: `@fastify/rate-limit` + honeypot/captcha simples para evitar spam; não expor dados pessoais em rotas públicas (LGPD).
- **Onde mexer**: model `Intencao`, `src/routes/intencoes.routes.ts`.

---

## 🔧 8. Robustez e Manutenção
**Complexidade:** Baixa

- [x] `PUT /artigos/:id` e `DELETE /artigos/:id` retornam **500** quando o id não existe (`P2025` do Prisma) — resolvido globalmente no `setErrorHandler` (`P2025` → `404`, `P2002` → `409`) e schema `404` adicionado em `DELETE /artigos/:id`.
- [x] `GET /artigos/admin/todos` sem paginação e devolvendo `conteudo` completo de todos os artigos — paginado com filtros/contadores (`resumo`) e usando `CAMPOS_LISTA_ADMIN` ([[2026-12-22-Sessao-04]]).
- [x] Pasta `dist/` está versionada no git apesar do `.gitignore` → `git rm -r --cached dist` executado ([[2026-12-22-Sessao-04]] — pendente commitar).
- [x] `package-lock.json` fora de sincronia com o `package.json` — validado com `npm ls --depth=0` íntegro na raiz e em `backend/` ([[2026-12-22-Sessao-04]]).
- [x] Imagens órfãs no Supabase Storage ao trocar capa ou excluir artigo — `backend/src/lib/storage.ts` remove o arquivo antigo em modo best-effort ([[2026-12-22-Sessao-04]]).
- [ ] Gerar documentação OpenAPI/Swagger: `jsonSchemaTransform` já é exportado em `src/app.ts`, falta registrar `@fastify/swagger` + `@fastify/swagger-ui`.
- [x] Testes automatizados (`app.inject()` do Fastify) cobrindo login, troca de senha, CRUD de artigos, limpeza de storage e horários via `npm run test:api` (`tsx --test`, 13/13 passando — [[2026-12-22-Sessao-04]]).

---

## Outras ideias soltas (avaliar)
- Dízimo/doações: página com chave PIX e QR Code (pode ser uma [[#📄 5. Páginas Institucionais e Documentos (PDF)|Página]] estática).
- Galeria de fotos por evento (reaproveitando upload de imagem).
- Agendamento de batizados/casamentos (evolução do item 6).
- Feed RSS de notícias (`GET /artigos/rss.xml`).
