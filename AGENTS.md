# AGENTS.md — Catraca

Venda de ingressos para eventos pequenos. Node 20 + Express + SQLite (better-sqlite3), tudo em Docker.

## Comandos
- Subir (build + seed automática): `./scripts/up.sh`  → web e API em http://localhost:3000
- Derrubar: `./scripts/down.sh`
- Gates (sintaxe, isolamento de features, estado, testes): `./scripts/gates.sh`
- Sem Docker (dev rápido): `npm ci && npm run gates` / `npm start`

## Contas da seed
- organizador A: `organizador.a@catraca.test` / `OrgA@123`
- organizador B: `organizador.b@catraca.test` / `OrgB@123`
- participante: `participante@catraca.test` / `Part@123`
- chave de parceiro (header `X-Api-Key`): `catraca-partner-key-dev`

## Regras do projeto
1. Regras de negócio R01–R13 estão em `docs/PRD.md`; o brief é a fonte de verdade.
2. Cada feature vive em `src/features/NN-nome/` e exporta `register(app, ctx)`. **Uma feature não importa outra** (gate G2). Código compartilhado fica em `src/domain/` e `src/lib/`.
3. Lotação (R07) só é garantida dentro de `purchaseTicket` (`src/domain/tickets.js`), em transação de escrita. Nunca conferir vaga fora dela.
4. Transições de status do ingresso só por `UPDATE ... WHERE status = '<origem>'` (resposta tardia do gateway não pode sobrescrever cancelamento).
5. Não commitar segredos nem o diretório `data/`.
6. Feature nova ou alterada: atualize spec/plano/contrato em `docs/features/` e o `estado.json`.
7. Quem implementou NÃO avalia: avaliações são feitas por outra sessão/agente e ficam em `docs/features/<feature>/avaliacoes/` (índice e fluxo do avaliador em `docs/avaliacoes/`); relatório commitado nunca é editado.

## Mapa dos artefatos
- PRD: `docs/PRD.md`
- Por feature (`F1`..`F6`): `docs/features/F?-*/{spec,plano,contrato}.md`
- Relatórios de avaliação: `docs/features/<feature>/avaliacoes/` (índice em `docs/avaliacoes/README.md`)
- Estado do projeto: `estado.json`
- Código: `src/` · Testes: `test/`
