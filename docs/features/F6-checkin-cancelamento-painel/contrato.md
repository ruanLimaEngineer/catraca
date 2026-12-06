# F6 — contrato de avaliação
Pré-requisitos: organizador A logado; evento `E1` (lotação 2→3, preço 100→150) com ingressos comprados.

| Item | Verificação | Esperado |
|---|---|---|
| F6-I01 | Check-in de ingresso confirmado | "Entrada liberada" |
| F6-I02 | Mesmo código de novo | "Ingresso já utilizado" |
| F6-I03 | Código de ingresso pendente/recusado | "Ingresso não confirmado" |
| F6-I04 | Código `ZZZZZZZZ` e código de ingresso de outro evento | "Ingresso inválido para este evento" |
| F6-I05 | Evento cancelado, check-in de ingresso (estornado) | "Evento cancelado" |
| F6-I06 | Cancelar evento publicado; recarregar vitrine e listagem da API | evento some de ambas; compra pela API: 404 `event_not_available` |
| F6-I07 | Em ≤ 10 s após cancelar | confirmados `refunded`, pendentes `cancelled` |
| F6-I08 | Aguardar > 45 s com ingresso lento pendente no cancelamento | continua `cancelled` |
| F6-I09 | Painel de E1 (3 confirmados, 1 check-in, preço mudou) | Confirmados 3, Pendentes 0, Check-ins 1, Vagas disponíveis 0, Receita R$ 350,00, Estornados 0 |
| F6-I10 | Painel de evento cancelado (1 estornado) | Vagas disponíveis 0, Receita R$ 0,00, Estornados 1 |
| F6-I11 | Cancelar rascunho ou evento já cancelado | 409 / sem efeito; evento cancelado não volta a publicar |
| F6-I12 | Outro organizador chama `POST .../checkin` ou `.../cancelar` do evento | 404, sem efeito |

## Mapeamento critério → itens
- F6-C1 → F6-I01..F6-I05 · F6-C2 → F6-I06, F6-I11 · F6-C3 → F6-I07, F6-I08
- F6-C4 → F6-I09, F6-I10 · F6-C5 → F6-I10

## Cross-feature cobertos aqui
- **X07 (F3→F6):** E1 com compras da vitrine e da API; painel (F6-I09) soma ambos.
- **X08 (F4→F6):** F6-I08 (cancelamento + resposta tardia do gateway).
- **X09 (F2→F6):** a página de gestão do dono (F2) exibe Painel, Check-in e Cancelamento; para outro organizador, 404 (F6-I12).
