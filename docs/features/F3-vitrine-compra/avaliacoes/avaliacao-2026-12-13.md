# Avaliação independente: F3 Vitrine e compra

- **Data:** 2026-12-13 (execução entre 18:57 e 19:06, horário −03:00)
- **Commit avaliado:** `7218fe1` (`7218fe1cc34781d59f7edd2312bb46224e2173a5`, `main`), clone limpo de `https://github.com/ruanLimaEngineer/catraca.git` em pasta nova
- **Ferramenta e modelo:** Claude Code, subagente `general-purpose` com contexto vazio; modelo `claude-opus-5-5` (Opus 5.5)
- **Isolamento:** não implementei nenhuma parte do projeto; contexto separado do implementador (subagente novo, sem histórico das sessões de implementação). Não li `docs/verificacoes/` antes de terminar. Produto executado a partir do clone limpo.
- **Contrato exercitado:** `docs/features/F3-vitrine-compra/contrato.md`

## Pré-requisitos de ambiente usados
- macOS 26.6.2, Docker 28.5.1, Docker Compose v2.40.3, curl 8.7.1, jq. Produto subido com `./scripts/up.sh` no clone; app em `http://localhost:3000`; gateway em modo padrão (`GATEWAY_DELAY_SCALE=1`, conferido no container), ou seja, F4 ativa.
- Eventos publicados pelo organizador A (F2). Participantes criados pela interface (`POST /cadastro`), cada um com o seu cookie jar. Contagens de ingressos e preços gravados conferidos por consulta **somente leitura** ao SQLite do container.

## Itens do contrato

| Item | Verificação | Veredito | Evidência (trecho literal) |
|---|---|---|---|
| F3-I01 | Deslogado, `GET /` lista só publicados | APROVADO | E1 em rascunho: `vitrine deslogado contém E1? 0`; depois de publicar: `E1 Jazz Aval 185750 :: 17/01/2027 21:00 · Bar do Avaliador · R$ 100,00 Vagas disponíveis: 2`. Rascunho X: `contém X (rascunho)? 0 ; contém Y (publicado)? 1`. Status de todos os eventos exibidos na vitrine (banco): `[{"status":"published","n":5}]`. Cancelado E3: `vitrine contém E3? 0` |
| F3-I02 | Participante compra com `4000000000000001` | APROVADO | `POST /eventos/evt_gddvzu/comprar -> 302 /meus-ingressos (em 0.0s)`; `t+0.1s Meus ingressos: E1 Jazz Aval 185750 \| pendente \| MQ66JBKV`. Outra compra: `302 http://localhost:3000/meus-ingressos t=0.003003s` → `Y Vitrine 185951 \| pendente \| LJE92G4V` |
| F3-I03 | Lotação 2 com 2 ocupando; `GET /` | APROVADO | E1 (C1 confirmado + T2 pendente): vitrine `Vagas disponíveis: 0 Ingressos esgotados` (participante logado). Evento U (lotação 1, comprado pela API), deslogado: `Vagas disponíveis: 0 Ingressos esgotados` |
| F3-I04 | `POST /eventos/{id}/comprar` em evento esgotado | APROVADO | `tentativa de compra na vitrine por P: 409 ; corpo: Ingressos esgotados`; `Meus ingressos de P (deve haver só 1 ingresso de E1): 1`. Em U: `compra P1 na vitrine -> 409` |
| F3-I05 | Cartão `123` | APROVADO | `cartão 123 -> 422 ; corpo: O número do cartão deve ter 16 dígitos.`; 17 dígitos `-> 422`; `ingressos de Y no banco antes/depois: [{"n":3}] / [{"n":3}]` |
| F3-I06 | "Meus ingressos": colunas e só os próprios | APROVADO | `<thead><tr><th>Evento</th><th>Status</th><th>Código</th></tr></thead>`; P1: `Y Vitrine 185951 \| pendente \| FNPPLARZ`, `Y Vitrine 185951 \| pendente \| LJE92G4V`; P2: `Y Vitrine 185951 \| pendente \| RNGEMPGX`; `códigos de P2 aparecem para P1? 0` |
| F3-I07 | Dois ingressos, códigos diferentes | APROVADO | P1 tem `FNPPLARZ` e `LJE92G4V` (coluna `code` é `UNIQUE` no esquema) |
| F3-I08 | Lotação 5, 30 compras simultâneas | APROVADO | **Pela vitrine** (30 `POST /eventos/evt_d2vf3z/comprar` em paralelo com `xargs -P 30`, 6 participantes): `5 302` / `25 409`; banco `[{"status":"pending","n":5}]`; vitrine `Vagas disponíveis: 0 Ingressos esgotados`. **Pela API** (comando do passo 15): E4 `5 202` / `25 409`, E5 `5 202` / `25 409`, extras E6, E7 e E8 `5 202` / `25 409` cada |
| F3-I09 | Mudar o preço e comprar de novo | APROVADO | Evento W: compra pela vitrine a R$ 10,00, `edição preço 10->20: 302`, nova compra; banco: `[{"email":"p1.185951@example.com","price_cents":1000,"status":"confirmed"},{"email":"p2.185951@example.com","price_cents":2000,"status":"confirmed"}]`; `Painel W: Confirmados: 2 \| ... \| Receita: R$ 30,00`. Em E1 (100 → 150): `Receita: R$ 350,00` com 3 confirmados |
| F3-I10 | Organizador logado tenta comprar | APROVADO | `organizador A compra -> 403 (Acesso negado - Catraca) ; vitrine de A mostra: Apenas participantes compram ingressos`; deslogado `POST comprar -> 302 .../entrar` |

Verificação extra: compra pela vitrine em evento cancelado (E3) e em rascunho (X) → `404 (Evento indisponível - Catraca)`, nenhum ingresso criado.

## Mapeamento critério → itens (PRD)
- F3-C1 → F3-I01: **APROVADO** · F3-C2 → F3-I02: **APROVADO** · F3-C3 → F3-I03, F3-I04: **APROVADO** · F3-C4 → F3-I08: **APROVADO**
- F3-C5 → F3-I06, F3-I07: **APROVADO** · F3-C6 → F3-I05: **APROVADO** · F3-C7 → F3-I09: **APROVADO**

## Cross-feature
- **X02 (F1→F3):** participantes P1 e P2, criados por `POST /cadastro` (F1), compram; cada um vê só os seus (`códigos de P2 aparecem para P1? 0`). **APROVADO**
- **X03 (F2→F3):** rascunho fora da vitrine, publicado aparece (F3-I01); depois da mudança de preço em F2, o ingresso novo grava 2000 e o antigo mantém 1000 (F3-I09). **APROVADO**

## Veredito final
**F3: APROVADA.** Todos os 10 itens do contrato aprovados no commit `7218fe1`.
