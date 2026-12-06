# F4 — contrato de avaliação
Pré-requisitos: app no ar, evento publicado (lotação ≥ 2), `GATEWAY_DELAY_SCALE=1`.

| Item | Verificação | Esperado |
|---|---|---|
| F4-I01 | Compra pela API com `4000000000000001`; `GET /api/partner/tickets/{id}` a cada segundo | `pending` e, em ≤ 5 s, `confirmed` |
| F4-I02 | Compra com `4000000000000002` | `declined` em ≤ 5 s |
| F4-I03 | Compra com `4000000000000004` | `pending` até ≥ 30 s e `declined` até 45 s; vaga ocupada nesse intervalo |
| F4-I04 | Após I03 declinar, `availableSeats` na listagem da API | volta a subir (vaga liberada) |
| F4-I05 | Compra com `4000000000000003` | `pending` até ≥ 30 s e depois `confirmed` |
| F4-I06 | Cartão com final desconhecido (ex.: `4000000000000009`) | `declined` em ≤ 5 s |
| F4-I07 | A resposta de `POST .../purchases` e da vitrine | volta imediatamente (< 1 s), com ingresso `pending` |
| F4-I08 | Comprar com `...0003`, cancelar o evento antes de 30 s (F6), esperar 45 s | ingresso permanece `cancelled` |
| F4-I09 | Reiniciar o app com ingresso lento pendente | ele ainda é resolvido após o restart |

## Mapeamento critério → itens
- F4-C1 → F4-I01, F4-I02, F4-I03, F4-I05, F4-I06 · F4-C2 → F4-I01, F4-I05 · F4-C3 → F4-I02, F4-I04
- F4-C4 → F4-I08 · F4-C5 → F4-I07

## Cross-feature cobertos aqui
- **X04 (F3→F4):** compra pela vitrine (F3) fica `pendente` e passa a `confirmado` sozinha (F4-I01 via "Meus ingressos").
