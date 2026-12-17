---
tipo: moc
projeto: api-paroquia-sf
status: em-progresso
criado: 2026-12-10
atualizado: 2026-12-16
tags:
  - projeto/api-paroquia-sf
  - tipo/moc
---

# 🧠 API-Paroquia-SF — Cérebro do Projeto

> API do site da Paróquia São Fidélis: notícias, horários de missas, documentação e ações da igreja.

## ⚡ Ponto de Retomada
- [[00-Contexto-Ativo]] — Estado atual, onde paramos e próximos passos imediatos.

## 🗺️ Mapa do Conhecimento
- **Arquitetura**: [[Visao-Geral]]
- **Decisões (ADRs)**: [[ADR-001-Categorias-Fixas-No-Codigo]] · modelo: [[ADR-000-Template]]
- **Módulos e Features**: [[_Indice-Modulos]] → [[Modulo-Artigos]], [[Modulo-Horarios]], [[Modulo-Padres]], [[Modulo-Igrejas]], [[Modulo-Autenticacao]]
- **Pendências e Bugs**: [[Backlog-e-Bugs]]
- **Roadmap / Ideias guardadas**: [[Ideias-Futuras]]

## 🕒 Últimas Sessões
- [[2026-12-16-Sessao-03]] — Configuração de deploy full-Vercel (criação de `vercel.json` na raiz para SPA / correção do 404 em `/admin`).
- [[2026-12-15-Sessao-02]] — Remoção de intenções via WhatsApp e hardening completo de segurança (+ modal Alterar senha).
- [[2026-12-10-Sessao-01]] — Criação do brain, módulo de Horários, categorias/filtro/busca/destaque em Artigos.

## 📌 Metadados
- **Projeto**: `Site + API Paróquia São Fidélis` (`site-paroquia-sf`)
- **Raiz**: `C:\Users\Ramom Souza\Documents\GitHub\site-paroquia-sf` (frontend na raiz, API em `backend/`)
- **Fase Atual**: Repositório unificado (frontend + backend) → expansão de features da paróquia
