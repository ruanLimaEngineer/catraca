# PRD — Catraca (MVP)

## 1. Contexto
A Catraca vende ingressos para eventos pequenos (shows em bar, workshops, meetups). Este PRD traduz o brief
da fundadora em features que se conectam. A primeira tentativa falhou porque cada feature funcionava sozinha
mas quebrava ao se encontrar com as outras (evento cancelado ainda deixava entrar, painel somava estorno como
receita, lotação estourava sob concorrência). Por isso este PRD declara o que cada feature **provê** e
**consome**, e traz critérios **cross-feature** para cada dependência.

Atores: visitante, participante, organizador (só via seed) e parceiro (API com chave).

## 2. Regras do brief (R01–R13)
- **R01** Evento: nome, início, local, lotação (int ≥ 1), preço (> 0). Início no futuro ao criar e editar.
- **R02** Evento nasce rascunho. Só publicado e não cancelado aparece na vitrine/API de parceiros e aceita compras.
- **R03** Lotação nunca menor que vagas ocupadas. Preço novo vale só para compras futuras.
- **R04** Página de gestão com URL própria (editar, publicar, cancelar, check-in, painel).
- **R05** Vagas ocupadas = pendentes + confirmados. Disponíveis = lotação − ocupadas; cancelado = 0.
- **R06** Compra de 1 ingresso (vitrine ou parceiro); nasce pendente, ocupa vaga, resposta sem esperar o gateway.
- **R07** Sem vaga: "Ingressos esgotados" / `sold_out`. Ocupadas nunca passam da lotação, nem com concorrência.
- **R08** Gateway aprova → confirmado; recusa → recusado e libera a vaga.
- **R09** Código único por ingresso; "Meus ingressos" mostra evento, status e código.
- **R10** Check-in com mensagens exatas, na ordem: inválido → cancelado → não confirmado → já utilizado → liberada.
- **R11** Cancelar evento publicado é irreversível; confirmados→estornados e pendentes→cancelados em ≤ 10 s; gateway tardio não altera.
- **R12** Painel: Confirmados, Pendentes, Check-ins, Vagas disponíveis, Receita (preço vigente na compra), Estornados.
- **R13** Cada organizador só vê/opera os próprios eventos (inclusive por URL direta); participante e visitante não acessam a área.

## 3. Features, o que provêm e consomem
| ID | Feature | Provê | Consome |
|---|---|---|---|
| F1 | Contas e sessões | usuário autenticado e papel (`req.user`), guards de papel, seed | — |
| F2 | Eventos e gestão | modelo de evento, ownership (R13), página de gestão com seções plugáveis, `availableSeats` | F1 |
| F3 | Vitrine e compra | `purchaseTicket` (vaga atômica), vitrine, "Meus ingressos", ingresso `pending` | F1, F2 |
| F4 | Gateway simulado | resolução assíncrona `pending → confirmed/declined` | F3 |
| F5 | API de parceiros | 3 rotas com contrato fixo, chave de parceiro | F2, F3 (e observa F4) |
| F6 | Check-in, cancelamento e painel | check-in, cancelamento do evento, painel | F2, F3, F4 |

## 4. Grafo de dependências e waves
```mermaid
graph LR
  F1 --> F2 --> F3
  F1 --> F3
  F3 --> F4
  F3 --> F5
  F2 --> F5
  F2 --> F6
  F3 --> F6
  F4 --> F6
```
- **Wave 1:** F1 · **Wave 2:** F2 · **Wave 3:** F3
- **Wave 4 (paralela):** F4, F5 e F6, cada uma na sua branch e integrada por PR (ver README).

## 5. Critérios de aceite por feature
**F1 — Contas e sessões**
- F1-C1 Participante cria conta (nome, e-mail, senha), entra e sai.
- F1-C2 Organizador não se cadastra pelo produto; contas existem só pela seed.
- F1-C3 Seed cria 2 organizadores e 1 participante e roda de novo sem erro.
- F1-C4 Visitante e participante não acessam a área do organizador (**R13**).

**F2 — Eventos e gestão**
- F2-C1 Criar evento com todos os campos; nasce rascunho (**R01, R02**).
- F2-C2 Data de início no passado é rejeitada ao criar e ao editar (**R01**).
- F2-C3 Publicar torna o evento visível para venda (**R02**).
- F2-C4 Reduzir lotação abaixo das vagas ocupadas é rejeitado; aumentar é aceito (**R03**).
- F2-C5 Cada evento tem página de gestão com URL própria (**R04**).
- F2-C6 Organizador só vê/opera os próprios eventos, pela lista e pela URL direta (**R13**).
- F2-C7 Evento cancelado não pode ser editado nem republicado (**R11**).

**F3 — Vitrine e compra**
- F3-C1 Vitrine lista só eventos publicados e não cancelados (**R02**).
- F3-C2 Compra pela vitrine nasce pendente, é respondida na hora e ocupa vaga (**R05, R06**).
- F3-C3 Sem vaga, a vitrine exibe "Ingressos esgotados" (**R07**).
- F3-C4 30 compras simultâneas em evento de lotação 5 resultam em exatamente 5 aceitas (**R07**).
- F3-C5 "Meus ingressos" mostra evento, status e código único de cada ingresso (**R09**).
- F3-C6 Cartão com ≠ 16 dígitos é rejeitado antes de criar o ingresso.
- F3-C7 O ingresso grava o preço vigente na compra (**R03**).

**F4 — Gateway simulado**
- F4-C1 Final 0001 aprova e 0003 aprova (2–5 s e 30–40 s); 0002, 0004 e demais recusam (2–5 s / 30–40 s).
- F4-C2 Aprovação deixa o ingresso confirmado (**R08**).
- F4-C3 Recusa deixa o ingresso recusado e libera a vaga (**R08, R05**).
- F4-C4 Resposta tardia nunca altera ingresso cancelado ou estornado (**R11**).
- F4-C5 A compra é respondida sem esperar o gateway (**R06**).

**F5 — API de parceiros**
- F5-C1 Sem `X-Api-Key` ou com chave inválida: 401 `{"error":"unauthorized"}` nas 3 rotas.
- F5-C2 `GET /api/partner/events` lista só publicados e não cancelados, com `availableSeats`.
- F5-C3 `POST .../purchases` responde 202; erros na ordem 422 → 404 → 409 (`invalid_request`, `event_not_available`, `sold_out`).
- F5-C4 `GET /api/partner/tickets/{id}` devolve o ingresso de qualquer canal; inexistente = 404 `ticket_not_found`.
- F5-C5 Compras pela API contam na lotação como as da vitrine (**R05, R07**).

**F6 — Check-in, cancelamento e painel**
- F6-C1 Check-in exibe a mensagem exata de cada situação, na ordem da regra (**R10**).
- F6-C2 Cancelar evento publicado é irreversível e o tira da vitrine e da API (**R11**).
- F6-C3 Em ≤ 10 s confirmados viram estornados e pendentes viram cancelados (**R11**).
- F6-C4 Painel mostra os 6 números com as definições do brief (**R12**).
- F6-C5 Vagas disponíveis = 0 em evento cancelado (**R05**).

## 6. Critérios cross-feature (um por dependência do grafo)
- **X01 (F1→F2)** Organizador autenticado cria evento e o outro organizador não o vê (lista nem URL). **R13**
- **X02 (F1→F3)** Participante autenticado compra e vê em "Meus ingressos" só os seus. **R09**
- **X03 (F2→F3)** Evento publicado em F2 aparece na vitrine; rascunho não; após mudar o preço, a compra seguinte usa o novo e a anterior mantém o antigo. **R02, R03**
- **X04 (F3→F4)** Ingresso pendente criado em F3 é confirmado/recusado pelo gateway sem intervenção. **R06, R08**
- **X05 (F3→F5)** Compra pela API ocupa vaga exatamente como a da vitrine (vitrine mostra esgotado após compras da API). **R05, R07**
- **X06 (F2→F5)** Publicar/cancelar em F2 aparece/desaparece na listagem da API. **R02, R11**
- **X07 (F3→F6)** Painel conta compras da vitrine e da API. **R12**
- **X08 (F4→F6)** Após cancelar, a resposta tardia do gateway não muda estornado/cancelado. **R11**
- **X09 (F2→F6)** A página de gestão de F2 exibe check-in, painel e cancelamento de F6 para o dono. **R04, R12**
- **X10 (F4→F5)** O status do ingresso consultado pela API reflete a decisão do gateway (pending → confirmed/declined). **R08**

## 7. Cobertura das regras
R01 F2-C1/C2 · R02 F2-C1/C3, F3-C1 · R03 F2-C4, F3-C7 · R04 F2-C5 · R05 F3-C2, F6-C5 · R06 F3-C2, F4-C5 ·
R07 F3-C3/C4 · R08 F4-C2/C3 · R09 F3-C5 · R10 F6-C1 · R11 F6-C2/C3, F4-C4 · R12 F6-C4 · R13 F1-C4, F2-C6.

## 8. Fora de escopo
Deploy fora do local; gateway real, e-mail e notificações; app mobile e qualidade visual; cadastro de organizador
pelo produto; mais de um ingresso por compra, mapa de assentos, cancelamento/transferência pelo participante;
atualização em tempo real; tratamento sofisticado de fuso horário (fixo em −03:00).
