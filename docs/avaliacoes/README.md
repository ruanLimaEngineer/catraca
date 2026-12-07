# Avaliações independentes

**Status: avaliação independente ainda NÃO executada.** Nenhum relatório de avaliação independente existe neste repositório.

Em 2026-12-06 foi feita uma **verificação em execução** pelo próprio agente que mantém o projeto (não é independente): veja [../verificacoes/execucao-2026-12-06.md](../verificacoes/execucao-2026-12-06.md). Ela prova que o produto sobe e que o fluxo do avaliador passa (67/67), mas não substitui a avaliação por outro agente.

As features foram implementadas por um agente, e o requisito do desafio exige que a avaliação seja feita
por **outro** agente, com contexto separado (outra sessão ou subagente novo), exercitando o contrato de
cada feature (`docs/features/F?-*/contrato.md`).

Formato esperado de cada relatório (arquivo novo, nunca editado depois de commitado):
`docs/avaliacoes/F?-AAAA-MM-DD-hhmm.md` com: data, commit avaliado, ferramenta e modelo, e o veredito de cada
item do contrato com evidência (saída de comando, resposta HTTP ou screenshot).

Enquanto não houver relatório independente, `estado.json` marca as features como `implementada, verificada em execução, sem avaliação independente`
e `avaliacao_independente: false`. Não crie relatórios independentes sem executar a avaliação de verdade.
