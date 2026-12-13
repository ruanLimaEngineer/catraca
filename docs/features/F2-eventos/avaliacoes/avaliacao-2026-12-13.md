# Avaliação independente: F2 Eventos e gestão

- **Data:** 2026-12-13 (execução entre 18:57 e 19:06, horário −03:00)
- **Commit avaliado:** `7218fe1` (`7218fe1cc34781d59f7edd2312bb46224e2173a5`, `main`), clone limpo de `https://github.com/ruanLimaEngineer/catraca.git` em pasta nova
- **Ferramenta e modelo:** Claude Code, subagente `general-purpose` com contexto vazio; modelo `claude-opus-5-5` (Opus 5.5)
- **Isolamento:** não implementei nenhuma parte do projeto; contexto separado do implementador (subagente novo, sem histórico das sessões de implementação). Não li `docs/verificacoes/` antes de terminar. Produto executado a partir do clone limpo.
- **Contrato exercitado:** `docs/features/F2-eventos/contrato.md`

## Pré-requisitos de ambiente usados
- macOS 26.6.2, Docker 28.5.1, Docker Compose v2.40.3, curl 8.7.1, jq. Produto subido com `./scripts/up.sh` no clone; app em `http://localhost:3000`.
- Organizador A (`organizador.a@catraca.test`) e B (`organizador.b@catraca.test`) logados por `POST /entrar`, cada um com o seu cookie jar. Datas futuras com 35–40 dias de folga (`2027-01-17T21:00`, `2027-01-22T21:00`); "ontem" = `2026-12-12T21:00`.
- Conferência de "evento inalterado" por consulta **somente leitura** ao SQLite do container.

## Itens do contrato

| Item | Verificação | Veredito | Evidência (trecho literal) |
|---|---|---|---|
| F2-I01 | Criar evento (lotação 2, R$ 100,00, data futura) | APROVADO | `POST /organizador/eventos -> 302 /organizador/eventos/evt_gddvzu`; gestão: `título='Gestão: E1 Jazz Aval 185750 - Catraca' status='Rascunho'` |
| F2-I02 | Criar evento com data de ontem | APROVADO | `POST /organizador/eventos (ontem) -> 422 ; erros: A data de início precisa estar no futuro.`; `eventos na lista de A antes/depois: 1/1 ; 'Ontem Aval 185750' na lista: 0` |
| F2-I03 | Editar evento com data no passado | APROVADO | `editar com data de ontem -> 422 ; erros: A data de início precisa estar no futuro.`; `startsAt antes: value="2027-01-22T21:00" \| depois: value="2027-01-22T21:00"` |
| F2-I04 | Publicar | APROVADO | `POST publicar -> 302 /organizador/eventos/evt_gddvzu`; `status gestão: Publicado`; API passa a listar `{"id":"evt_gddvzu",...,"priceCents":10000,"availableSeats":2}` |
| F2-I05 | Com 2 ocupados, lotação para 1 | APROVADO | E1 com C1 confirmado + T3 confirmado: `editar lotação=1 -> 422 ; erros: A lotação não pode ser menor que as vagas ocupadas (2).`; formulário depois: `name="capacity" ... value="2" name="price" value="100,00"` |
| F2-I06 | Lotação 3 e preço R$ 150,00 | APROVADO | `editar lotação=3 preço=150,00 -> 302 /organizador/eventos/evt_gddvzu`; formulário: `value="3"`, `value="150,00"`; API: `"priceCents":15000,"availableSeats":1` |
| F2-I07 | URL de gestão abre para o dono | APROVADO | `dono GET /organizador/eventos/evt_6ks5df -> 200 ; título='Gestão: X Rascunho 185951 - Catraca' ; status=Rascunho ; <b>Local:</b> Bar do Avaliador` |
| F2-I08 | B abre a URL do evento de A | APROVADO | `B GET /organizador/eventos/evt_gddvzu -> 404 ; título='Evento não encontrado - Catraca' ; nome E1: 0 ; 'Painel': 0 ; 'R$ 350': 0 ; código C1: 0 ; 'Confirmados': 0 ; texto: ... Organizador B Sair Evento não encontrado Evento não encontrado.`; rascunho de A também: `B GET /organizador/eventos/evt_6ks5df -> 404 ; nome presente: 0`; B em `POST .../editar` e `.../publicar` de E1: `404` |
| F2-I09 | Lista `/organizador` de B | APROVADO | `lista /organizador de B contém nome de E1? 0 ; contém id E1? 0` |
| F2-I10 | Evento cancelado: editar e publicar | APROVADO | E3 cancelado: `POST editar E3 -> 409 ; erros: Evento cancelado não pode ser editado.`; `POST publicar E3 -> 409 ; erros: Evento cancelado não pode ser republicado.`; página: `form editar: 0 ; texto: Evento cancelado: não pode ser editado nem republicado.` (forms presentes: só `/sair` e `/checkin`). Banco depois da tentativa (nome "editado", lotação 9, preço 1,00): `{"name":"E3 Cancel Aval 185750","capacity":5,"price_cents":5000,"status":"cancelled"}`, sem mudança. O mesmo vale para K: `publicar K cancelado -> 409`, `editar K -> 409`, banco `{"name":"K Cancelado 185951","capacity":2,"price_cents":1000,"status":"cancelled"}` |
| F2-I11 | Lotação 0 ou preço 0 | APROVADO | `lotação=0 preço=100,00 -> 422 ; A lotação deve ser um número inteiro maior ou igual a 1.`; `lotação=1 preço=0 -> 422 ; O preço deve ser maior que zero.`; `preço=0,00 -> 422`; extras `lotação=-1 -> 422`, `lotação=1.5 -> 422`; `eventos na lista de A antes/depois: 5/5` |

## Mapeamento critério → itens (PRD)
- F2-C1 → F2-I01, F2-I11: **APROVADO** · F2-C2 → F2-I02, F2-I03: **APROVADO** · F2-C3 → F2-I04: **APROVADO**
- F2-C4 → F2-I05, F2-I06: **APROVADO** · F2-C5 → F2-I07: **APROVADO** · F2-C6 → F2-I08, F2-I09: **APROVADO** · F2-C7 → F2-I10: **APROVADO**

## Cross-feature
- **X01 (F1→F2):** A logado (F1) cria E1 (F2-I01); B logado (F1) não vê E1 na lista (`0`) nem pela URL (`404`, sem nome/números/ingressos). **APROVADO**

## Veredito final
**F2: APROVADA.** Todos os 11 itens do contrato aprovados no commit `7218fe1`.
