# F2 — Eventos e gestão: spec
- Evento: `id` (`evt_xxxxxx`), organizador, nome, local, início (epoch ms, interpretado em −03:00), lotação, preço (centavos), status `draft|published|cancelled`.
- Validação R01 em `validateEventInput` (`src/domain/events.js`); mesma função para criar e editar.
- `updateEvent` roda em transação: rejeita lotação < vagas ocupadas (R03) e evento cancelado (R11).
- Preço novo não reescreve ingressos já vendidos (cada ingresso grava o próprio preço).
- Ownership (R13): `loadOwnedEvent` responde 404 genérico (sem dados) quando o evento não é do organizador logado.
- Página de gestão `/organizador/eventos/:id` (R04) compõe detalhes + edição + publicação + **seções plugáveis** (`ctx.managementSections`), usadas por F6 (painel, check-in, cancelamento).
- Provê: modelo de evento, `availableSeats`, ownership, gestão. Consome: F1.
