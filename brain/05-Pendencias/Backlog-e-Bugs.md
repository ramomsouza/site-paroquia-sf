---
tipo: pendencias
projeto: api-paroquia-sf
status: ativo
criado: 2026-12-10
atualizado: 2026-12-31
tags:
  - projeto/api-paroquia-sf
  - tipo/pendencias
---

# 📋 Backlog, Pendências e Bugs — API-Paroquia-SF

Hub: [[00-Home]] | Contexto: [[00-Contexto-Ativo]] | Roadmap: [[Ideias-Futuras]]

## 🔥 Prioridade Alta / Próximos Passos
- [ ] Atualizar/validar deploys na Vercel (`site-paroquia-sf` e `api-paroquia-sf`) após o push da [[2026-12-31-Sessao-05]] e confirmar **Settings → Git** de `api-paroquia-sf` apontando para `ramomsouza/site-paroquia-sf` (para auto-deploy dos próximos pushes)
- [x] **Commitar e dar `git push`** de todas as alterações da [[2026-12-31-Sessao-05]] ([[Modulo-Eventos]], `Matriz.tsx` reformulada e correções dos Tópicos 1 e 2 da auditoria)
- [x] Configurar `FRONTEND_URL` na Vercel (origem do site em produção) — [[Modulo-Autenticacao]]
- [x] Trocar a senha do admin em produção (via modal **"Alterar senha"** em `/admin`) — [[Modulo-Autenticacao]]
- [x] Revisar, commitar e dar `git push` das alterações da [[2026-12-22-Sessao-04]] (`449867c2`, incluindo a remoção de `dist/` do índice Git)
- [x] Configurar e autenticar MCPs do **Supabase** e da **Vercel** (`~/.gemini/config/mcp_config.json`) — [[2026-12-31-Sessao-05]]

## 🐛 Bugs Conhecidos
- Nenhum bug crítico aberto no momento. (O 1 artigo legado com `categoria = "Artigo"` era apenas de teste e pode ser excluído depois quando o MCP do Supabase estiver autenticado; `CATEGORIAS_ARTIGO` permanece inalterado conforme [[ADR-001-Categorias-Fixas-No-Codigo]].)

## 🛠️ Dívidas Técnicas e Melhorias Futuras
- **Tópico 3 da Auditoria (Performance, SEO & Faxina — levantado na [[2026-12-31-Sessao-05]])**:
  - [ ] **Otimizar imagens estáticas (~50,8 MB no `dist/`)**: converter as 35 imagens usadas em `src/assets/` para WebP otimizado (ex.: `sagrada_familia.png` 6,1 MB, `roma.jpg` 5,2 MB, `sao_sebastiao.png` 4,8 MB, `logo.png` 1,85 MB → ~30 KB) e adicionar `loading="lazy"` / `decoding="async"` nas tags `<img>`.
  - [ ] **Code-splitting (`React.lazy` + `Suspense`)** em `src/routes.tsx` para separar o Painel Admin + TipTap + parser iCal do bundle público (hoje monolítico com ~955 kB).
  - [ ] **Remover código morto e arquivos obsoletos**:
    - 11 páginas legadas não importadas em `src/pages/churchs/` (`Amaro.tsx`, `CristoRei.tsx`, `NSAparecida.tsx`, `NSFatima.tsx`, `NSMilagres.tsx`, `NSRosario.tsx`, `RitaCassia.tsx`, `SagradaFamilia.tsx`, `SantaAna.tsx`, `Sebastiao.tsx`, `Vicente.tsx`).
    - 20 imagens órfãs em `src/assets/` somando **46,66 MB** nunca referenciadas.
    - `src/components/Cards.tsx`, `netlify.toml`, `public/_redirects`, `public/vite.svg`, `gh-pages` + `homepage` em `package.json`, `babel-plugin-react-compiler` não configurado, `jsonSchemaTransform` sem uso em `backend/src/app.ts` e `server.ts`.
  - [ ] **SEO & `index.html`**: corrigir favicon (`href="/logo.ico"` em vez de `public/logo.ico`), adicionar `<meta name="description">`, Open Graph base, `theme-color`, `<link rel="preconnect">` para Google Fonts, `document.title` dinâmico por rota, `robots.txt` e `sitemap.xml`.
  - [ ] **Backend robustez extra**: trocar `Promise.all(create)` por `createManyAndReturn` em lotes (`horarios`/`padres`), adicionar `connection_limit=1` no exemplo de `DATABASE_URL`, graceful shutdown no `server.ts`, e expandir testes para `padres`, `igrejas`, `upload` e `ping`.
- **Conteúdo pendente das capelas** (detalhado em [[Modulo-Igrejas]] — *sem necessidade de preencher `historia` das capelas*):
  - [ ] Horários de missa (7 capelas: Cristo Rei, Santo Amaro, N. Sra. de Fátima, Santa Rita, N. Sra. Aparecida, N. Sra. do Rosário, Santa Ana)
  - [ ] Mapa embutido + distância do Santuário (3 capelas: Santa Rita, N. Sra. Aparecida, Santa Ana)
  - [ ] Foto de fachada da **Capela Santa Ana** (hoje usa `temp.png`)
  - [ ] Endereço completo com rua/número (4 capelas: N. Sra. de Fátima, Santa Rita, N. Sra. Aparecida, Santa Ana)
  - [ ] Foto do interior na galeria (4 capelas: Cristo Rei, Santa Rita, N. Sra. Aparecida, Santa Ana)
- Demais itens de robustez (Swagger/OpenAPI) e features de roadmap detalhados em [[Ideias-Futuras]]

## ✅ Concluídos Recentemente
- [x] Blindagem de segurança e correção completa de bugs (Tópicos 1 e 2 da auditoria): Stored XSS (`sanitize-html` + `DOMPurify`), upload magic bytes + `.rotate()` + limite 4 MB, RLS nas 7 tabelas + `token_version` + índices (`20261231140000_seguranca_rls_e_indices`), `api/index.ts`, limpeza de capas órfãs em Padres/Igrejas, parser Google Agenda (`COUNT`/`BYDAY` mensal), `Header`/`index.css`, memory leaks de `createObjectURL` e 21/21 testes passando — [[2026-12-31-Sessao-05]]
- [x] Implementar [[Modulo-Eventos]] (Ideia 3 de [[Ideias-Futuras]]) e reformular `Matriz.tsx` — [[2026-12-31-Sessao-05]]
- [x] Aplicar migrations pendentes no Supabase (`20261210180000_horarios_categorias_destaque` e `20261210233000_padres_e_igrejas`) e corrigir script `npm run prisma:deploy` — [[2026-12-22-Sessao-04]]
- [x] Corrigir todos os 11 erros de ESLint no frontend (`react-refresh/only-export-components` e `react-hooks/set-state-in-effect`) sem `eslint-disable` — [[2026-12-22-Sessao-04]]
- [x] Paginar `GET /artigos/admin/todos` (sem `conteudo`, com filtros/contadores) e limpar capas órfãs no Supabase Storage em `PUT`/`DELETE` — [[Modulo-Artigos]], [[2026-12-22-Sessao-04]]
- [x] Migrar Prisma para `backend/prisma.config.ts` (removendo aviso de `package.json#prisma`), recriar `backend/.env.example`, remover `dist/` do rastreamento do Git e conferir lockfiles (`npm ls --depth=0` limpo na raiz e em `backend/`) — [[2026-12-22-Sessao-04]]
- [x] Criar suíte de testes automatizados do backend com `app.inject()` + `node:test` (`npm run test:api`, 13/13 passando) — [[2026-12-22-Sessao-04]]
- [x] Remoção do envio de intenções via WhatsApp (`/intencoes` reformulada para orientação presencial + ajustes em `Home`, `Contacts`, `Services`) — [[2026-12-15-Sessao-02]]
- [x] Hardening completo de segurança ([[Modulo-Autenticacao]] / [[Ideias-Futuras]] item 7): `prisma/seed.ts` por env, `.gitignore` liberando `seed.ts`, `backend/.env.example`, CORS restrito a `FRONTEND_URL`, `@fastify/rate-limit` no login/troca de senha, `setErrorHandler` seguro (`P2025`→`404`, `P2002`→`409`, `500` genérico em produção), `api/index.ts` sem `stack` em produção, `PUT /auth/senha` e modal no `/admin`.
- [x] Inicializar o cérebro do projeto ([[2026-12-10-Sessao-01]])
- [x] Módulo de horários ([[Modulo-Horarios]])
- [x] Categorias fixas, busca, filtro e destaque ([[Modulo-Artigos]])
- [x] Validação devolvendo 500 em rotas com schema 400 → error handler global
- [x] Corrigir módulos corrompidos no frontend (`site-paroquia-sf`) e conectar artigos + horários à API ([[2026-12-10-Sessao-01]])
