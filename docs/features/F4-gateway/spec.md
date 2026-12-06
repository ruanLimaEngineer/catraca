# F4 — Gateway simulado: spec
- Processo interno (poller de 250 ms) que resolve ingressos `pending`; não depende de timers em memória, então sobrevive a restart.
- Decisão por final do cartão: `0001`/`0003` aprovam; `0002`, `0004` e demais recusam.
- Atraso por ingresso (determinístico a partir do id): rápidos 2,0–4,2 s; lentos (0003/0004) 30–38 s. `GATEWAY_DELAY_SCALE` reduz tempos só para desenvolvimento (padrão 1 = brief).
- Transição **condicional**: `UPDATE tickets SET status=? WHERE id=? AND status='pending'`. Se o evento foi cancelado, o ingresso já não é `pending`, então a resposta tardia é ignorada (R11).
- Recusa libera vaga porque `declined` não conta como ocupado (R05).
- Provê: resolução assíncrona. Consome: F3 (ingressos `pending`).
