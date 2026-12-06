# Avaliações independentes

**Status: ainda não executadas.** Nenhum relatório de avaliação existe neste repositório.

As features foram implementadas por um agente, e o requisito do desafio exige que a avaliação seja feita
por **outro** agente, com contexto separado (outra sessão ou subagente novo), exercitando o contrato de
cada feature (`docs/features/F?-*/contrato.md`).

Formato esperado de cada relatório (arquivo novo, nunca editado depois de commitado):
`docs/avaliacoes/F?-AAAA-MM-DD-hhmm.md` com: data, commit avaliado, ferramenta e modelo, e o veredito de cada
item do contrato com evidência (saída de comando, resposta HTTP ou screenshot).

Enquanto não houver relatório, `estado.json` marca as features como `implementada_nao_avaliada` e
`ultimo_relatorio: null`. Não crie relatórios sem executar a avaliação de verdade.
