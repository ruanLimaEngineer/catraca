# Avaliação independente: F6 Check-in, cancelamento e painel

- **Data:** 2026-12-13 (execução entre 18:57 e 19:06, horário −03:00)
- **Commit avaliado:** `7218fe1` (`7218fe1cc34781d59f7edd2312bb46224e2173a5`, `main`), clone limpo de `https://github.com/ruanLimaEngineer/catraca.git` em pasta nova
- **Ferramenta e modelo:** Claude Code, subagente `general-purpose` com contexto vazio; modelo `claude-opus-5-5` (Opus 5.5)
- **Isolamento:** não implementei nenhuma parte do projeto; contexto separado do implementador (subagente novo, sem histórico das sessões de implementação). Não li `docs/verificacoes/` antes de terminar. Produto executado a partir do clone limpo.
- **Contrato exercitado:** `docs/features/F6-checkin-cancelamento-painel/contrato.md`
- **Fluxo do avaliador (passos 1–17):** resultado completo, com evidência de cada passo, em [`docs/avaliacoes/fluxo-avaliador-2026-12-13.md`](../../../avaliacoes/fluxo-avaliador-2026-12-13.md). Resumo: **passos 1 a 17 APROVADOS** (tabela abaixo).

## Pré-requisitos de ambiente usados
- macOS 26.6.2, Docker 28.5.1, Docker Compose v2.40.3, curl 8.7.1, jq. Produto subido com `./scripts/up.sh` no clone; app em `http://localhost:3000`; gateway em modo padrão (`GATEWAY_DELAY_SCALE=1`).
- Organizador A logado; E1 = `evt_gddvzu` (lotação 2 → 3, preço R$ 100,00 → R$ 150,00) com compras da vitrine (C1) e da API (T2, T3, T4), montado pelos passos 2–9 do fluxo. Check-in via `POST /organizador/eventos/{id}/checkin` (campo `code`); a mensagem lida no elemento `id="mensagem"` da página de gestão; o painel lido na tabela `id="painel"`.
- Estados de ingresso conferidos por `GET /api/partner/tickets/{id}`; contagens por consulta **somente leitura** ao SQLite do container.

## Itens do contrato

| Item | Verificação | Veredito | Evidência (trecho literal) |
|---|---|---|---|
| F6-I01 | Check-in de ingresso confirmado | APROVADO | `C1 (MQ66JBKV): Entrada liberada`; ingresso da API `GTH78CAT -> Entrada liberada ; API: {...,"status":"confirmed","checkedIn":true}`; ingresso da vitrine `66V6JRNH -> Entrada liberada` |
| F6-I02 | Mesmo código de novo | APROVADO | `C1 de novo: Ingresso já utilizado` |
| F6-I03 | Código pendente / recusado | APROVADO | Recusado: `C2 (Z9HECXDE): Ingresso não confirmado` (T2 `"status":"declined"`); pendente: `check-in de ingresso PENDENTE (7QUT7VDS, status pending) -> Ingresso não confirmado`; recusado: `(PPFXLBP2, status declined) -> Ingresso não confirmado` |
| F6-I04 | `ZZZZZZZZ` e código de outro evento | APROVADO | `ZZZZZZZZ: Ingresso inválido para este evento`; C3 de E2 (evento de B) no check-in de E1: `A check-in C3 (RNXX8X4Y) em E1: Ingresso inválido para este evento`; `' zzzzzzzz ' -> Ingresso inválido para este evento` |
| F6-I05 | Evento cancelado, ingresso estornado | APROVADO | `check-in C6 (QH3AJ7JP) em E3: Evento cancelado` (T6 `"status":"refunded"`); no evento M, depois de cancelar: `check-in do ingresso da API após cancelar -> Evento cancelado` |
| F6-I06 | Cancelar publicado; vitrine, API e compra | APROVADO | `cancelar E3 -> 302`; `vitrine contém E3? 0 ; API contém E3? 0`; `compra E3 pela API: {"error":"event_not_available"} HTTP404`; vitrine também recusa: `compra em evento cancelado E3 -> 404 (Evento indisponível - Catraca)` |
| F6-I07 | ≤ 10 s após cancelar | APROVADO | `cancel+0.2s T6=refunded T5=cancelled`. Evento M (vitrine + API): `cancel+0.1s Meus ingressos PM: M Misto 190528 \| cancelado \| PKSDDQYD;M Misto 190528 \| estornado (check-in feito) \| 66V6JRNH ; API ticket: {...,"status":"refunded","checkedIn":true}` |
| F6-I08 | > 45 s com ingresso lento pendente no cancelamento | APROVADO | T5 (0003) pendente no cancelamento (`t5+3.3s ... T5=pending`); `t5+45.0s T5: {"ticketId":"tkt_j3yyga","code":"4WUAUHYC","eventId":"evt_vvmkj2","status":"cancelled","checkedIn":false} HTTP200` |
| F6-I09 | Painel de E1 (3 confirmados, 1 check-in, preço mudou) | APROVADO | `Painel E1: Confirmados: 3 \| Pendentes: 0 \| Check-ins: 1 \| Vagas disponíveis: 0 \| Receita: R$ 350,00 \| Estornados: 0` (antes do check-in: `Check-ins: 0`) |
| F6-I10 | Painel de evento cancelado (1 estornado) | APROVADO | `Painel E3: Confirmados: 0 \| Pendentes: 0 \| Check-ins: 0 \| Vagas disponíveis: 0 \| Receita: R$ 0,00 \| Estornados: 1`; K: `Confirmados: 0 \| Pendentes: 0 \| Check-ins: 0 \| Vagas disponíveis: 0 \| Receita: R$ 0,00 \| Estornados: 1` |
| F6-I11 | Cancelar rascunho ou já cancelado | APROVADO | `cancelar rascunho X -> 409 ; erros: Só é possível cancelar eventos publicados. ; X status: Rascunho`; K já cancelado: ingressos antes `[{"status":"refunded","n":1}]`, `cancelar K de novo -> 302 ; status: Cancelado ; ingressos: [{"status":"refunded","n":1}]` (sem efeito); `publicar K cancelado -> 409 ; Evento cancelado não pode ser republicado.`; K fora da vitrine (`0`) e da API (`[]`) |
| F6-I12 | Outro organizador em `.../checkin` ou `.../cancelar` | APROVADO | B em E1: `POST checkin (código de T3=V2AEEKMX, confirmado sem check-in) -> 404 ; Evento não encontrado`; `POST cancelar E1 -> 404`; depois: `T3 -> {...,"status":"confirmed","checkedIn":false}`, E1 segue na API, painel igual (`Check-ins: 1`). B em H: `checkin -> 404`, `cancelar -> 404`; `H continua publicado` |

## Mapeamento critério → itens (PRD)
- F6-C1 (mensagens de R10 na ordem) → F6-I01..F6-I05: **APROVADO**
- F6-C2 (cancelamento irreversível, sai da vitrine e da API) → F6-I06, F6-I11: **APROVADO**
- F6-C3 (≤ 10 s estornados/cancelados) → F6-I07, F6-I08: **APROVADO**
- F6-C4 (6 números do painel) → F6-I09, F6-I10: **APROVADO** · F6-C5 (vagas 0 no cancelado) → F6-I10: **APROVADO**

## Cross-feature
- **X07 (F3→F6):** painel de E1 soma C1 (vitrine) + T3 e T4 (API): `Confirmados: 3`, `Receita: R$ 350,00`. Evento M: 1 da vitrine + 1 da API confirmados → `Confirmados: 2 ... Receita: R$ 80,00`; depois de cancelar, `Estornados: 2`. **APROVADO**
- **X08 (F4→F6):** F6-I08 (T5 continua `cancelled` em t5+45.0s). **APROVADO**
- **X09 (F2→F6):** gestão do dono mostra `<h2>Editar</h2> <h2>Painel</h2> <h2>Check-in</h2> <h2>Cancelamento</h2>`; para outro organizador, `404` (F6-I12). **APROVADO**

## Fluxo do avaliador: resumo dos passos 1–17

| Passo | Veredito | Evidência principal |
|---|---|---|
| 1 | APROVADO | `./scripts/up.sh` → `Healthy`; seed: 3 contas `302` |
| 2 | APROVADO | E1 `Rascunho`; vitrine `0`; API `0` |
| 3 | APROVADO | `422 ; A data de início precisa estar no futuro.` |
| 4 | APROVADO | API `"priceCents":10000,"availableSeats":2` |
| 5 | APROVADO | `pendente` (t+0.1s) → `confirmado` (t+4.3s), C1 `MQ66JBKV` |
| 6 | APROVADO | `202 pending`, `availableSeats":0` |
| 7 | APROVADO | `{"error":"sold_out"} HTTP409`; vitrine `Ingressos esgotados` |
| 8 | APROVADO | T2 `declined` em t+45.3s; `availableSeats":1`; T3 `confirmed` em t+3.2s |
| 9 | APROVADO | lotação 1 `422`; 150/3 `302`; painel `3 \| 0 \| 0 \| 0 \| R$ 350,00 \| 0` |
| 10 | APROVADO | `Entrada liberada` / `Ingresso já utilizado` / `Ingresso não confirmado` / `Ingresso inválido para este evento`; `Check-ins: 1` |
| 11 | APROVADO | B: lista sem E1, URL `404` sem dados; participante `403`; deslogado `302 /entrar`; C3 `Ingresso inválido para este evento` |
| 12 | APROVADO | T6 `confirmed` em t5+3.3s; cancelamento em t5+3.4s |
| 13 | APROVADO | fora da vitrine/API; `404 event_not_available`; `cancel+0.2s T6=refunded T5=cancelled`; editar `409` |
| 14 | APROVADO | T5 `cancelled` em t5+45.0s; C6 `Evento cancelado`; painel `0 \| 0 \| 0 \| 0 \| R$ 0,00 \| 1` |
| 15 | APROVADO | E4 e E5: `5 202` / `25 409`; painel `Confirmados: 5`, `Vagas disponíveis: 0` em ≤ 4.5 s (mais 3 rodadas extras iguais) |
| 16 | APROVADO | 6× `{"error":"unauthorized"} HTTP401`; `invalid_request HTTP422`; `ticket_not_found HTTP404` |
| 17 | APROVADO | `gates: APROVADO`; após `down.sh`: `curl -> 000`, `docker ps` do projeto `[]`; `up.sh` de novo, seed `302` ×3 |

## Veredito final
**F6: APROVADA.** Todos os 12 itens do contrato aprovados no commit `7218fe1`. Fluxo do avaliador (passos 1–17) aprovado no mesmo commit.
