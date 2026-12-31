---
tipo: pendencias
projeto: api-paroquia-sf
status: ativo
criado: 2026-12-10
atualizado: 2026-12-31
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

## 📅 3. Agenda e Eventos Paroquiais (implementado na [[2026-12-31-Sessao-05]])
**Complexidade:** Média

- [x] `model Evento` + `Artigo.eventoId?` (`onDelete: SetNull`) em `backend/prisma/schema.prisma` e migration `20261231131500_eventos` aplicada no Supabase.
- [x] API completa em `backend/src/routes/eventos.routes.ts` (`/api/eventos` e `/eventos`) com `?de=&ate=`, detalhe com artigos vinculados e limpeza de capa órfã no Storage.
- [x] Testes automatizados em `backend/tests/eventos.test.ts` (3 testes novos; suíte total 16/16).
- [x] Frontend público (`/eventos`, `/eventos/:slug`, link no `Header`) e aba **Eventos** no Painel Admin (`/admin?aba=eventos`).
- *(Pendente futuro quando [[#👥 4. Pastorais e Movimentos (Comunidades/Capelas já implementado)|Pastorais]] existir)*: adicionar `pastoralId?` em `Evento`.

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

## ⚡ Quick Wins & Novas Oportunidades (Auditoria [[2026-12-31-Sessao-05]])
- [ ] **Destaques e Próximos Eventos na Home**: exibir em `Home.tsx` os 3 últimos artigos em destaque (`GET /artigos?destaque=true`) e os 3 próximos eventos (`GET /eventos?de=...`). *(Complexidade: Baixa)*
- [ ] **Completar ligação `Artigo ↔ Evento` na UI + filtro por categoria no Admin**: adicionar seletor de evento em `SecaoArtigosAdmin.tsx`, retornar `evento: { id, titulo, slug }` em `GET /artigos/:slug` para linkar no `ArticleDetail.tsx`, e adicionar filtro `?categoria=` na listagem admin de artigos. *(Complexidade: Baixa)*
- [ ] **Unificar horários de Confissões, Secretaria e Capelas pela API `/horarios`**: substituir horários hardcoded em `Services.tsx`, `Contacts.tsx`, `Intencoes.tsx` e `IgrejaDetalhe.tsx` (link `/horarios?local=<nome>` com pré-filtro automático em `Horarios.tsx`). *(Complexidade: Baixa)*
- [ ] **Botão "Adicionar ao Calendário" (`.ics` / Google Calendar) + Compartilhar no WhatsApp** em `EventoDetalhe.tsx` e `ArticleDetail.tsx`. *(Complexidade: Baixa)*
- [ ] **Calendário Mensal Interativo em `/eventos`**: usar `GET /eventos?de=&ate=` para navegação por mês e alternância cards/grade mensal. *(Complexidade: Média)*
- [ ] **Gestão de Múltiplos Editores da PASCOM (`/admin/usuarios` + Autor nos Artigos)**: `role` (`ADMIN | EDITOR`) em `Admin`, tela para gerenciar membros da PASCOM e exibição do nome do autor nos artigos. *(Complexidade: Média)*
- [ ] **Prévias Ricas para WhatsApp/Redes Sociais (Open Graph dinâmico)**: função serverless leve na Vercel servindo `og:title`, `og:description` e `og:image` reais para bots em `/artigos/:slug` e `/eventos/:slug`. *(Complexidade: Média)*

---

## Outras ideias soltas (avaliar)
- Dízimo/doações: página com chave PIX e QR Code (pode ser uma [[#📄 5. Páginas Institucionais e Documentos (PDF)|Página]] estática).
- Galeria de fotos por evento (reaproveitando upload de imagem).
- Agendamento de batizados/casamentos (evolução do item 6).
- Feed RSS de notícias (`GET /artigos/rss.xml`).
