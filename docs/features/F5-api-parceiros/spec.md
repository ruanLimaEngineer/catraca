# F5 — API de parceiros: spec
- Prefixo `/api/partner`, header `X-Api-Key` comparado em tempo constante com `PARTNER_API_KEY` (padrão de dev no README).
- Ordem dos erros da compra: chave (401) → corpo (422 `invalid_request`: JSON inválido, `buyerEmail` mal formado, `cardNumber` que não seja string de 16 dígitos) → evento (404 `event_not_available`: inexistente, rascunho ou cancelado) → vaga (409 `sold_out`).
- A chave é validada **antes** do parse do JSON, então requisição sem chave e com corpo inválido responde 401.
- Compra usa `purchaseTicket` (F3) com `channel='api'`, sem vínculo com conta de participante.
- Listagem: eventos `published`, com `id`, `name`, `startsAt` (ISO −03:00), `priceCents`, `availableSeats` (R05).
- Consulta de ingresso de qualquer canal: `ticketId`, `code`, `eventId`, `status`, `checkedIn`.
- Provê: contrato fixo de parceiros. Consome: F2 (eventos), F3 (compra), e expõe estados decididos por F4.
