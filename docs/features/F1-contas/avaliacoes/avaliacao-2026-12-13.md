# Avaliação independente: F1 Contas e sessões

- **Data:** 2026-12-13 (execução entre 18:57 e 19:06, horário −03:00)
- **Commit avaliado:** `7218fe1` (`7218fe1cc34781d59f7edd2312bb46224e2173a5`, `main`), clone limpo de `https://github.com/ruanLimaEngineer/catraca.git` em pasta nova
- **Ferramenta e modelo:** Claude Code, subagente `general-purpose` com contexto vazio; modelo `claude-opus-5-5` (Opus 5.5)
- **Isolamento:** não implementei nenhuma parte do projeto; contexto separado do implementador (subagente novo, sem histórico das sessões de implementação). Não li `docs/verificacoes/` antes de terminar. Produto executado a partir do clone limpo.
- **Contrato exercitado:** `docs/features/F1-contas/contrato.md`

## Pré-requisitos de ambiente usados
- macOS 26.6.2, Docker 28.5.1, Docker Compose v2.40.3, curl 8.7.1, jq. Produto subido com `./scripts/up.sh` no clone; app em `http://localhost:3000`.
- Requisições com `curl` e cookie jar por ator. A leitura do papel gravado e a contagem de contas foram feitas por consulta **somente leitura** ao SQLite do container (`docker compose exec -T app node -e "new (require('better-sqlite3'))('/data/catraca.db',{readonly:true})..."`).
- Os dois reinícios de F1-I07 foram feitos com os scripts do projeto (`./scripts/down.sh` + `./scripts/up.sh`), às 19:02 e às 19:05.

## Itens do contrato

| Item | Verificação | Veredito | Evidência (trecho literal) |
|---|---|---|---|
| F1-I01 | `POST /cadastro` com nome, e-mail novo e senha ≥ 6 | APROVADO | `POST /cadastro (senha 6 chars) -> 302 / ; Set-Cookie: sid=f823013b56dc815cad7efd5f25f2bcda331792bec7a9…`; em seguida `GET /meus-ingressos -> 200 ; nav: <span>Novo 185951</span>` (sessão ativa). No fluxo: `POST /cadastro -> 302 / ; set-cookie: Set-Cookie: sid=d890…` |
| F1-I02 | `POST /cadastro` com e-mail repetido | APROVADO | `POST /cadastro e-mail repetido -> 422 ; erros: Este e-mail já está cadastrado.` (o mesmo e-mail em MAIÚSCULAS também: `-> 422 ; Este e-mail já está cadastrado.`) |
| F1-I03 | `POST /entrar` com as credenciais da seed | APROVADO | `POST /entrar organizador.a@catraca.test -> 302 /organizador cookie=sid=`; `organizador.b@catraca.test -> 302 /organizador cookie=sid=`; `participante@catraca.test -> 302 / cookie=sid=` |
| F1-I04 | `POST /entrar` com senha errada | APROVADO | `senha errada -> 401 ; erros: E-mail ou senha inválidos. ; set-cookie: 0` |
| F1-I05 | `POST /sair` e depois `GET /organizador` | APROVADO | logado como A: `GET /organizador -> 200`; `POST /sair -> 302 / ; Set-Cookie: sid=; HttpOnly; Path=/; Max-Age=0; SameSite=Lax`; `GET /organizador (mesmo navegador) -> 302 /entrar`; reenviando o token antigo à mão: `-> 302 http://localhost:3000/entrar` (a sessão foi apagada no servidor) |
| F1-I06 | Cadastro sem campo de papel; `role=organizer` no POST | APROVADO | `GET /cadastro -> 200 ; campos do form: name="name" name="email" name="password" ; menciona papel/role? 0`; `POST /cadastro com role=organizer -> 302 / ; GET /organizador -> 403 (Acesso negado - Catraca) ; GET /meus-ingressos -> 200`; banco: `[{"email":"role.185951@example.com","role":"participant"}]` |
| F1-I07 | Reiniciar o app duas vezes | APROVADO | Reinício 1 (19:02:05 `down.sh`, 19:02:07 `up.sh`): `seed após reinício 1: organizador.a@catraca.test=302 organizador.b@catraca.test=302 participante@catraca.test=302`; banco: `[{"email":"organizador.a@catraca.test","n":1},{"email":"organizador.b@catraca.test","n":1},{"email":"participante@catraca.test","n":1}]`. Reinício 2 (19:05:43 `down.sh`, 19:05:45 `up.sh` → `Container catraca_app Healthy`): as 3 contas `-> 302`; `usuários=[{"n":16}]` antes e depois; `organizer n:1`, `organizer n:1`, `participant n:1` |
| F1-I08 | Logado como participante, `GET /organizador` | APROVADO | `GET /organizador -> 403 título='Acesso negado - Catraca' texto='Esta área é exclusiva de organizadores.'`; também `GET /organizador/eventos/evt_6ks5df -> 403` |
| F1-I09 | Deslogado, `GET /organizador` | APROVADO | `deslogado GET /organizador -> 302 http://localhost:3000/entrar`; `GET /organizador/eventos/evt_6ks5df` deslogado `-> 302 .../entrar` |

## Mapeamento critério → itens (PRD)
- F1-C1 (cria conta, entra e sai) → F1-I01, F1-I03, F1-I05: **APROVADO**
- F1-C2 (organizador só pela seed) → F1-I06: **APROVADO**
- F1-C3 (seed 2 org + 1 participante, idempotente) → F1-I07: **APROVADO**
- F1-C4 (visitante e participante fora da área, R13) → F1-I08, F1-I09: **APROVADO**

## Veredito final
**F1: APROVADA.** Todos os 9 itens do contrato aprovados no commit `7218fe1`.
