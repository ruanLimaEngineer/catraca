# F1 — contrato de avaliação
Pré-requisitos: `./scripts/up.sh`; app em http://localhost:3000.

| Item | Verificação | Esperado |
|---|---|---|
| F1-I01 | `POST /cadastro` com nome, e-mail novo, senha ≥ 6 | 302 para `/`, cookie `sid` definido |
| F1-I02 | `POST /cadastro` com e-mail repetido | 422 com mensagem de e-mail já cadastrado |
| F1-I03 | `POST /entrar` com credenciais da seed (README) | 302 e cookie `sid` |
| F1-I04 | `POST /entrar` com senha errada | 401 com mensagem de credenciais inválidas |
| F1-I05 | `POST /sair` e depois `GET /organizador` | redireciona para `/entrar` |
| F1-I06 | Formulário de cadastro não tem campo de papel; enviar `role=organizer` no POST | conta criada continua participante |
| F1-I07 | Reiniciar o app duas vezes | sobe sem erro; as 3 contas continuam entrando (sem duplicar) |
| F1-I08 | Logado como participante, `GET /organizador` | 403 |
| F1-I09 | Deslogado, `GET /organizador` | 302 para `/entrar` |

## Mapeamento critério → itens
- F1-C1 → F1-I01, F1-I03, F1-I05
- F1-C2 → F1-I06
- F1-C3 → F1-I07
- F1-C4 → F1-I08, F1-I09
