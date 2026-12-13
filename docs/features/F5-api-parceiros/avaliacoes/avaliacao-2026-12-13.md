# Avaliação independente: F5 API de parceiros

- **Data:** 2026-12-13 (execução entre 18:57 e 19:06, horário −03:00)
- **Commit avaliado:** `7218fe1` (`7218fe1cc34781d59f7edd2312bb46224e2173a5`, `main`), clone limpo de `https://github.com/ruanLimaEngineer/catraca.git` em pasta nova
- **Ferramenta e modelo:** Claude Code, subagente `general-purpose` com contexto vazio; modelo `claude-opus-5-5` (Opus 5.5)
- **Isolamento:** não implementei nenhuma parte do projeto; contexto separado do implementador (subagente novo, sem histórico das sessões de implementação). Não li `docs/verificacoes/` antes de terminar. Produto executado a partir do clone limpo.
- **Contrato exercitado:** `docs/features/F5-api-parceiros/contrato.md`

## Pré-requisitos de ambiente usados
- macOS 26.6.2, Docker 28.5.1, Docker Compose v2.40.3, curl 8.7.1, jq. Produto subido com `./scripts/up.sh` no clone; `$API` = `http://localhost:3000`; `$KEY` = `catraca-partner-key-dev` (README; conferida no container com `printenv PARTNER_API_KEY`).
- Eventos publicados, em rascunho e cancelados criados pelo organizador A pela interface. Em F5-I10, o `ticketId` de um ingresso comprado pela vitrine foi obtido por consulta **somente leitura** ao SQLite do container, porque a interface mostra só o código, não o id.

## Itens do contrato

| Item | Verificação | Veredito | Evidência (trecho literal) |
|---|---|---|---|
| F5-I01 | As 3 rotas sem header e com chave errada | APROVADO | `GET /api/partner/events sem header -> {"error":"unauthorized"} HTTP401`; `... chave errada -> {"error":"unauthorized"} HTTP401`; `POST /api/partner/events/evt_gddvzu/purchases sem header -> ... HTTP401`; `... chave errada -> ... HTTP401`; `GET /api/partner/tickets/tkt_grbvp2 sem header -> ... HTTP401`; `... chave errada -> ... HTTP401` |
| F5-I02 | `GET /api/partner/events` | APROVADO | Chaves de cada item: `[["availableSeats","id","name","priceCents","startsAt"]]`; tipos: `{"id":"string","name":"string","startsAt":"string","priceCents":"number","availableSeats":"number"}`; exemplo: `{"id":"evt_gddvzu","name":"E1 Jazz Aval 185750","startsAt":"2027-01-17T21:00:00-03:00","priceCents":10000,"availableSeats":2}`. Rascunho fora (`API listagem contém E1? 0` antes de publicar); cancelado fora (`API contém E3? 0`, K `[]`) |
| F5-I03 | `POST .../purchases` válido | APROVADO | `{"ticketId":"tkt_grbvp2","code":"Z9HECXDE","status":"pending"} HTTP202` |
| F5-I04 | Corpo inválido | APROVADO | Todos `{"error":"invalid_request"} HTTP422`: `{"buyerEmail":"a@example.com","cardNumber":"123"}`; `{"buyerEmail":"nao-e-email",...}`; `{"cardNumber":"4000000000000001"}` (sem e-mail); `{"buyerEmail":"a@example.com"}` (sem cartão); `{"buyerEmail":` (JSON quebrado); cartão numérico `4000000000000001` (não string); cartão de 17 dígitos |
| F5-I05 | Evento inexistente, rascunho e cancelado | APROVADO | `evento inexistente -> {"error":"event_not_available"} HTTP404`; `rascunho X -> {"error":"event_not_available"} HTTP404`; `cancelado K -> {"error":"event_not_available"} HTTP404`; E3 cancelado no fluxo: `{"error":"event_not_available"} HTTP404` |
| F5-I06 | Evento lotado | APROVADO | `t+0.1s compra: {"error":"sold_out"} HTTP409` (E1); rajadas: `25 409` em cada uma das 5 rodadas |
| F5-I07 | Ordem dos erros | APROVADO | `rascunho X + corpo inválido -> {"error":"invalid_request"} HTTP422`; `inexistente + JSON quebrado -> {"error":"invalid_request"} HTTP422`; `chave inválida + corpo inválido -> {"error":"unauthorized"} HTTP401`; `sem chave + corpo inválido -> {"error":"unauthorized"} HTTP401` |
| F5-I08 | `GET /api/partner/tickets/{ticketId}` | APROVADO | `{"ticketId":"tkt_grbvp2","code":"Z9HECXDE","eventId":"evt_gddvzu","status":"declined","checkedIn":false} HTTP200`; depois de check-in: `{"ticketId":"tkt_vgsqup","code":"GTH78CAT","eventId":"evt_45mkzm","status":"confirmed","checkedIn":true} HTTP200` |
| F5-I09 | Ticket inexistente | APROVADO | `ticket inexistente -> {"error":"ticket_not_found"} HTTP404` |
| F5-I10 | Ingresso da vitrine consultado pela API | APROVADO | `ingresso da vitrine (código FNPPLARZ, id tkt_x3zfxw ...) -> {"ticketId":"tkt_x3zfxw","code":"FNPPLARZ","eventId":"evt_bpf3bp","status":"declined","checkedIn":false} HTTP200` |

## Mapeamento critério → itens (PRD)
- F5-C1 → F5-I01: **APROVADO** · F5-C2 → F5-I02: **APROVADO** · F5-C3 → F5-I03..F5-I07: **APROVADO**
- F5-C4 → F5-I08..F5-I10: **APROVADO** · F5-C5 → F5-I06 e X05: **APROVADO**

## Cross-feature
- **X05 (F3→F5):** evento U com lotação 1: antes `Vagas disponíveis: 1 Número do cartão (16 dígitos) Comprar ingresso`; compra pela API `{"ticketId":"tkt_kgfv35","code":"65QTQLSY","status":"pending"} HTTP202`; depois, na vitrine (participante e deslogado): `Vagas disponíveis: 0 Ingressos esgotados`; compra na vitrine `-> 409`. Também no fluxo: após T2 pela API, a vitrine mostra `Ingressos esgotados` para o participante. **APROVADO**
- **X06 (F2→F5):** E1 publicado aparece (`"availableSeats":2`); E3 e K cancelados somem da listagem (`0`, `[]`). **APROVADO**
- **X10 (F4→F5):** T2 consultado pela API: `pending` (t+10/20/29 s) → `declined` (t+45.3s); T3: `pending` → `confirmed` (t+3.2s). **APROVADO**

## Veredito final
**F5: APROVADA.** Todos os 10 itens do contrato aprovados no commit `7218fe1`.
