# Avaliações independentes

**Status: todas as features aprovadas por avaliação independente (2026-12-13).**

A avaliação foi feita por um agente que **não implementou** o projeto: um subagente novo do Claude Code, de
contexto vazio (`claude-opus-5-5`), partindo de um clone limpo do GitHub, exercitando cada item de cada
`contrato.md` por comando/HTTP e o Fluxo do avaliador (passos 1–17). O avaliador só criou relatórios; não
alterou código, testes, contratos nem estado. Cada relatório está em um único commit e não foi editado depois.

Commit avaliado: `7218fe1`.

| Feature | Veredito | Relatório mais recente |
|---|---|---|
| F1 Contas e sessões | APROVADA (9/9) | [../features/F1-contas/avaliacoes/avaliacao-2026-12-13.md](../features/F1-contas/avaliacoes/avaliacao-2026-12-13.md) |
| F2 Eventos e gestão | APROVADA (11/11) | [../features/F2-eventos/avaliacoes/avaliacao-2026-12-13.md](../features/F2-eventos/avaliacoes/avaliacao-2026-12-13.md) |
| F3 Vitrine e compra | APROVADA (10/10) | [../features/F3-vitrine-compra/avaliacoes/avaliacao-2026-12-13.md](../features/F3-vitrine-compra/avaliacoes/avaliacao-2026-12-13.md) |
| F4 Gateway simulado | APROVADA (9/9) | [../features/F4-gateway/avaliacoes/avaliacao-2026-12-13.md](../features/F4-gateway/avaliacoes/avaliacao-2026-12-13.md) |
| F5 API de parceiros | APROVADA (10/10) | [../features/F5-api-parceiros/avaliacoes/avaliacao-2026-12-13.md](../features/F5-api-parceiros/avaliacoes/avaliacao-2026-12-13.md) |
| F6 Check-in, cancelamento e painel | APROVADA (12/12) | [../features/F6-checkin-cancelamento-painel/avaliacoes/avaliacao-2026-12-13.md](../features/F6-checkin-cancelamento-painel/avaliacoes/avaliacao-2026-12-13.md) |
| Fluxo do avaliador (passos 1–17) | APROVADO | [fluxo-avaliador-2026-12-13.md](fluxo-avaliador-2026-12-13.md) |

Conferir que um relatório nunca foi alterado (aparece em um único commit):

```bash
git log --format="%h %ad" --date=iso -- docs/features/F1-contas/avaliacoes/avaliacao-2026-12-13.md
```

Convenção para novas avaliações: arquivo novo em `docs/features/<feature>/avaliacoes/avaliacao-AAAA-MM-DD[-NN].md`,
nunca editando um relatório já commitado; depois, atualizar `ultimo_relatorio` no [estado.json](../../estado.json).

Antes disso, em 2026-12-06, houve uma verificação em execução feita pelo próprio implementador (não independente):
[../verificacoes/execucao-2026-12-06.md](../verificacoes/execucao-2026-12-06.md).
