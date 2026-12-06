# F5 — contrato de avaliação
Pré-requisitos: app no ar; `$KEY` = chave de parceiro do README; evento publicado `$E`.

| Item | Verificação | Esperado |
|---|---|---|
| F5-I01 | As 3 rotas sem header e com chave errada | 401 `{"error":"unauthorized"}` |
| F5-I02 | `GET /api/partner/events` | 200 com `id,name,startsAt,priceCents,availableSeats`; só publicados |
| F5-I03 | `POST .../$E/purchases` válido | 202 `{ticketId,code,status:"pending"}` |
| F5-I04 | Corpo com `cardNumber:"123"`; e-mail inválido; campo faltando; JSON quebrado | 422 `invalid_request` |
| F5-I05 | Evento inexistente / rascunho / cancelado | 404 `event_not_available` |
| F5-I06 | Evento lotado | 409 `sold_out` |
| F5-I07 | Evento rascunho **e** corpo inválido | 422 (corpo antes do evento); chave inválida e corpo inválido → 401 |
| F5-I08 | `GET /api/partner/tickets/{ticketId}` | 200 `{ticketId,code,eventId,status,checkedIn}` |
| F5-I09 | `GET /api/partner/tickets/inexistente` | 404 `{"error":"ticket_not_found"}` |
| F5-I10 | Ingresso comprado pela vitrine consultado pela API | 200 (qualquer canal) |

## Mapeamento critério → itens
- F5-C1 → F5-I01 · F5-C2 → F5-I02 · F5-C3 → F5-I03..F5-I07 · F5-C4 → F5-I08..F5-I10
- F5-C5 → F5-I06 e X05

## Cross-feature cobertos aqui
- **X05 (F3→F5):** evento lotação 1: compra pela API (F5) e a vitrine (F3) passa a mostrar "Ingressos esgotados".
- **X06 (F2→F5):** publicar (F2) faz o evento aparecer na listagem; cancelar (F6) o remove.
- **X10 (F4→F5):** consultar o ticket (F5-I08) repetidamente mostra `pending` → `confirmed`/`declined` conforme F4.
