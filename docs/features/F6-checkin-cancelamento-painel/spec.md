# F6 — Check-in, cancelamento e painel: spec
- Plugada na página de gestão (F2) via `ctx.managementSections`: seções Painel, Check-in e Cancelamento.
- **Check-in (R10)** `decideCheckin` em `checkin.js`, ordem fixa: código inexistente ou de outro evento → "Ingresso inválido para este evento"; evento cancelado → "Evento cancelado"; ingresso não confirmado → "Ingresso não confirmado"; já usado → "Ingresso já utilizado"; senão marca `checked_in=1` (UPDATE condicional) → "Entrada liberada".
- **Cancelamento (R11)** `POST /organizador/eventos/:id/cancelar`, em **uma transação**: evento `published→cancelled`, tickets `confirmed→refunded`, `pending→cancelled`. Instantâneo (≪ 10 s). Só eventos publicados; irreversível. Resposta tardia do gateway é neutralizada pelo UPDATE condicional de F4.
- **Painel (R12)**: Confirmados (status confirmed, com ou sem check-in), Pendentes, Check-ins (confirmed e checked_in), Vagas disponíveis (R05), Receita (soma de `price_cents` dos confirmados), Estornados.
- Provê: check-in, cancelamento, painel. Consome: F2 (gestão/ownership), F3 (ingressos), F4 (estados).
