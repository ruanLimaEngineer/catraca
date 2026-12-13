# Avaliação independente: F4 Gateway de pagamento simulado

- **Data:** 2026-12-13 (execução entre 18:57 e 19:06, horário −03:00)
- **Commit avaliado:** `7218fe1` (`7218fe1cc34781d59f7edd2312bb46224e2173a5`, `main`), clone limpo de `https://github.com/ruanLimaEngineer/catraca.git` em pasta nova
- **Ferramenta e modelo:** Claude Code, subagente `general-purpose` com contexto vazio; modelo `claude-opus-5-5` (Opus 5.5)
- **Isolamento:** não implementei nenhuma parte do projeto; contexto separado do implementador (subagente novo, sem histórico das sessões de implementação). Não li `docs/verificacoes/` antes de terminar. Produto executado a partir do clone limpo.
- **Contrato exercitado:** `docs/features/F4-gateway/contrato.md`

## Pré-requisitos de ambiente usados
- macOS 26.6.2, Docker 28.5.1, Docker Compose v2.40.3, curl 8.7.1, jq. Produto subido com `./scripts/up.sh` no clone; app em `http://localhost:3000`.
- `GATEWAY_DELAY_SCALE=1` conferido: `docker exec catraca_app printenv GATEWAY_DELAY_SCALE` → `1` (modo padrão, tempos reais do brief).
- Eventos publicados com lotação ≥ 2 (exceto o teste de vaga ocupada, com lotação 1). Consulta `GET /api/partner/tickets/{id}` a cada ~1 s, com tempo decorrido desde a compra. As esperas de 30–45 s foram **reais**.
- F4-I09 usou os scripts do projeto para reiniciar: `./scripts/down.sh` + `./scripts/up.sh`.

## Itens do contrato

| Item | Verificação | Veredito | Evidência (trecho literal) |
|---|---|---|---|
| F4-I01 | API com `...0001`, consulta a cada segundo | APROVADO | Evento G: `t+0.1s … t+3.1s 0001=pending` → `t+4.0s 0001=confirmed`. T3 (E1): `t+0.1s T3=pending`, `t+2.2s T3=pending`, `t+3.2s T3=confirmed`. T4: `t+3.2s T4=confirmed` |
| F4-I02 | Compra com `...0002` | APROVADO | `t+3.1s 0002=pending` → `t+4.0s 0002=declined` |
| F4-I03 | Compra com `...0004` | APROVADO | Evento Q (lotação 1): `t+30.2s status=pending availableSeats=0` … `t+37.2s status=pending availableSeats=0` → `t+38.1s status=declined availableSeats=1`. No fluxo (T2 em E1): `t+29.1s "status":"pending"` com `"availableSeats":0`; `t+45.3s ... "status":"declined"` |
| F4-I04 | Depois da recusa de I03, `availableSeats` | APROVADO | Q: `availableSeats=0` → `1` na recusa; em seguida `compra 0001 depois da recusa -> {"ticketId":"tkt_fupgud",...,"status":"pending"} HTTP202`. E1: `"availableSeats":0` → `"availableSeats":1`. G (lotação 10): `seats=6` com 4 pendentes → `seats=8` quando 0002 e 0009 recusam |
| F4-I05 | Compra com `...0003` | APROVADO | `t+30.2s … t+34.1s 0003=pending` → `t+35.1s 0003=confirmed` |
| F4-I06 | Final desconhecido (`...0009`) | APROVADO | `t+3.1s 0009=pending` → `t+4.0s 0009=declined` |
| F4-I07 | Resposta imediata (< 1 s) com `pending` | APROVADO | API: `compra 4000000000000001 -> {"ticketId":"tkt_3dryme","code":"MG66PE65","status":"pending"} HTTP202 t=0.002955s`; `...0002 ... t=0.002721s`; `...0009 ... t=0.002642s`; `...0003 ... t=0.003751s`. Vitrine: `P1 compra Y na vitrine -> 302 http://localhost:3000/meus-ingressos t=0.003003s` e logo depois `Y Vitrine 185951 \| pendente \| LJE92G4V` |
| F4-I08 | `...0003`, cancelar antes de 30 s, esperar 45 s | APROVADO | E3: T5 `tkt_j3yyga` (0003) comprado; `t5+3.4s cancelar E3 -> 302`; `cancel+0.2s T6=refunded T5=cancelled`; `t5+45.0s T5: {"ticketId":"tkt_j3yyga","code":"4WUAUHYC","eventId":"evt_vvmkj2","status":"cancelled","checkedIn":false} HTTP200` |
| F4-I09 | Reiniciar o app com ingresso lento pendente | APROVADO | `compra 0003 -> {"ticketId":"tkt_8mhrm7",...,"status":"pending"} HTTP202`; `compra 0004 -> {"ticketId":"tkt_vbrfk7",...,"status":"pending"} HTTP202`; `./scripts/down.sh` (t+0.1s) → `porta 3000 após down: 000 ; containers catraca: 0`; `./scripts/up.sh`; `t+10.9s após up: TR3=pending TR4=pending`; … `t+35.7s TR3(0003)=pending TR4(0004)=pending`; `t+36.8s TR4(0004)=declined seats=4`; `t+38.0s TR3(0003)=confirmed` |

## Mapeamento critério → itens (PRD)
- F4-C1 (decisão e tempo por final) → F4-I01, I02, I03, I05, I06: **APROVADO**
- F4-C2 (aprovação → confirmado) → F4-I01, F4-I05: **APROVADO**
- F4-C3 (recusa → recusado e libera vaga) → F4-I02, F4-I04: **APROVADO**
- F4-C4 (resposta tardia não altera cancelado/estornado) → F4-I08: **APROVADO**
- F4-C5 (compra respondida sem esperar o gateway) → F4-I07: **APROVADO**

## Cross-feature
- **X04 (F3→F4):** compra pela vitrine (F3) no passo 5: `t+0.1s ... \| pendente \| MQ66JBKV` … `t+3.3s ... pendente` → `t+4.3s E1 Jazz Aval 185750 \| confirmado \| MQ66JBKV` em "Meus ingressos", sem intervenção. **APROVADO**

## Veredito final
**F4: APROVADA.** Todos os 9 itens do contrato aprovados no commit `7218fe1`.
