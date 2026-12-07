# Catraca — venda de ingressos para eventos pequenos (MVP)

MVP construído em modo agente a partir do brief da fundadora (regras R01–R13). Stack: **Node 20 + Express +
SQLite (better-sqlite3)**, tudo em Docker.

> **Status honesto:** todas as features estão **implementadas e verificadas em execução** (fluxo do avaliador
> passos 1–17 executado em 2026-12-06 contra um banco novo: **67/67 verificações**, gates aprovados), mas **ainda
> sem avaliação independente** por agente de contexto separado: a verificação foi feita por quem implementou.
> Veja [docs/verificacoes/execucao-2026-12-06.md](docs/verificacoes/execucao-2026-12-06.md),
> [docs/avaliacoes/README.md](docs/avaliacoes/README.md) e [estado.json](estado.json).

## Como rodar
Pré-requisitos: Docker e Docker Compose (e Git).
```bash
./scripts/up.sh      # build + sobe + seed automática (pode rodar várias vezes)
./scripts/down.sh    # derruba tudo que a subida iniciou (o volume de dados é mantido)
./scripts/gates.sh   # gates: sintaxe, isolamento de features, estado.json e testes automatizados
node scripts/fluxo-avaliador.js   # fluxo do avaliador (passos 2–16, ~2 min; produto já no ar)
```
Sem Docker (opcional): `npm ci && npm run gates` e `npm start`.

## Endereços
- `$WEB` (vitrine e área do organizador): http://localhost:3000
- `$API` (API de parceiros): http://localhost:3000 (rotas em `/api/partner/...`)

## Credenciais (seed)
| Conta | E-mail | Senha |
|---|---|---|
| Organizador A | `organizador.a@catraca.test` | `OrgA@123` |
| Organizador B | `organizador.b@catraca.test` | `OrgB@123` |
| Participante | `participante@catraca.test` | `Part@123` |
| Chave de parceiro (`X-Api-Key`) | `catraca-partner-key-dev` | (chave de desenvolvimento; sobrescreva com `PARTNER_API_KEY`) |

O gateway de pagamento é simulado (nenhuma chave real): finais `0001`/`0003` aprovam (2–5 s / 30–40 s),
`0002`/`0004` e demais recusam.

## Mapa dos artefatos
- PRD: [docs/PRD.md](docs/PRD.md) (features, provê/consome, grafo, waves, critérios por feature e cross-feature, R01–R13)
- Por feature (spec, plano e contrato): [F1](docs/features/F1-contas) · [F2](docs/features/F2-eventos) ·
  [F3](docs/features/F3-vitrine-compra) · [F4](docs/features/F4-gateway) · [F5](docs/features/F5-api-parceiros) ·
  [F6](docs/features/F6-checkin-cancelamento-painel)
- Relatórios de avaliação independente: [docs/avaliacoes/](docs/avaliacoes) (**nenhum ainda**)
- Verificação em execução (não independente): [docs/verificacoes/](docs/verificacoes)
- Estado do projeto: [estado.json](estado.json)
- AGENTS.md: [AGENTS.md](AGENTS.md) (CLAUDE.md aponta para ele)
- **PRs da wave paralela (F4, F5, F6):**
  [#1 F4 gateway](https://github.com/ruanLimaEngineer/catraca/pull/1) ·
  [#2 F5 API de parceiros](https://github.com/ruanLimaEngineer/catraca/pull/2) ·
  [#3 F6 check-in, cancelamento e painel](https://github.com/ruanLimaEngineer/catraca/pull/3)

## Decisões
- **Stack:** Node + Express + SQLite em um único container: poucos componentes, subida simples e transações
  de escrita serializadas, o que facilita provar a lotação (R07).
- **R07 sob concorrência:** `purchaseTicket` ([src/domain/tickets.js](src/domain/tickets.js)) confere as vagas e
  grava o ingresso na mesma transação `BEGIN IMMEDIATE`; o SQLite serializa as escritas, então pendentes +
  confirmados nunca passam da lotação. `test/purchase.test.js` cobre 30 compras para lotação 5.
- **Resposta assíncrona do gateway (F4):** a compra responde `pending` imediatamente; um poller (250 ms) resolve
  os ingressos cujo atraso venceu (atraso determinístico a partir do id, então sobrevive a restart). A transição
  usa `UPDATE ... WHERE status='pending'`, por isso uma resposta tardia nunca sobrescreve `cancelled`/`refunded` (R11).
- **Cancelamento (F6):** uma transação muda o evento e os ingressos de uma vez (≪ 10 s).
- **Features isoladas:** cada feature é uma pasta em `src/features/NN-*`, carregada automaticamente; o gate G2 proíbe
  uma feature de importar outra. É o que permitiu F4, F5 e F6 em branches paralelas sem conflito de merge.
  A página de gestão (F2) expõe seções plugáveis que F6 preenche.
- **Avaliação independente:** a regra do desafio é que quem implementa não avalia. Por isso **não há relatórios
  de avaliação fabricados**: a avaliação deve ser feita por outra sessão/agente seguindo cada `contrato.md`. O que existe é
  uma verificação em execução feita pelo implementador, identificada como tal.
- **Compose:** o nome do projeto é fixado (`name: catraca`) para não colidir com outros projetos de mesma pasta.
- **Limitações conhecidas:** sem avaliação independente; verificação só por HTTP (sem navegador real); fuso fixo
  em −03:00; histórico de sessões sem expiração.
