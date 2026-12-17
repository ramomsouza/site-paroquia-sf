---
tipo: modulo
projeto: api-paroquia-sf
status: ativo
criado: 2026-12-10
atualizado: 2026-12-15
tags:
  - projeto/api-paroquia-sf
  - tipo/modulo
  - tipo/indice
---

# 🧩 Índice de Módulos e Features — API-Paroquia-SF

Hub: [[00-Home]] | Arquitetura: [[Visao-Geral]] | Contexto: [[00-Contexto-Ativo]]

## Módulos Registrados
- [[Modulo-Artigos]] — notícias/avisos/liturgia com estúdio de escrita, preview 1:1, busca e destaque.
- [[Modulo-Horarios]] — horários semanais (carrossel na Home, página `/horarios` e importação do Google Agenda).
- [[Modulo-Padres]] — gerenciamento de párocos/sacerdotes (`/padres` e card na Home).
- [[Modulo-Igrejas]] — gerenciamento das igrejas e capelas (cards da Home e páginas `/igrejas/:slug`).
- [[Modulo-Autenticacao]] — login, rate limit, `PUT /auth/senha`, modal de troca de senha, CORS restrito, error handler seguro e `prisma/seed.ts`.

## Módulos de suporte (sem nota própria)
- **Upload** — `src/routes/upload.routes.ts` (`POST /upload/imagem`, WebP via sharp → Supabase Storage).
- **Ping/Saúde** — `src/routes/ping.routes.ts`, `/saude`, `/api/saude`.

## Planejados
Ver [[Ideias-Futuras]]: Eventos, Pastorais/Comunidades, Páginas/Documentos, Intenções de Missa.
