# F3 — contrato de avaliação
Pré-requisitos: app no ar; evento publicado (F2) e participante logado; F4 ativa para ver confirmação.

| Item | Verificação | Esperado |
|---|---|---|
| F3-I01 | Deslogado, `GET /` | lista só publicados; rascunho não aparece |
| F3-I02 | Participante compra com cartão `4000000000000001` | redireciona para "Meus ingressos" na hora; ingresso `pendente` |
| F3-I03 | Evento lotação 2 com 2 compras ocupando vaga; `GET /` | exibe "Ingressos esgotados" no evento |
| F3-I04 | `POST /eventos/{id}/comprar` em evento esgotado | resposta com "Ingressos esgotados" (409), sem novo ingresso |
| F3-I05 | Cartão `123` | 422 e nenhum ingresso criado |
| F3-I06 | "Meus ingressos" | colunas Evento, Status, Código; só ingressos do próprio participante |
| F3-I07 | Dois ingressos | códigos diferentes |
| F3-I08 | Evento lotação 5; 30 compras simultâneas (participantes ou API) | exatamente 5 aceitas |
| F3-I09 | Mudar preço do evento e comprar de novo | ingresso novo grava o preço novo; o antigo mantém o anterior (conferir na Receita do painel) |
| F3-I10 | Organizador logado tenta comprar | 403 |

## Mapeamento critério → itens
- F3-C1 → F3-I01 · F3-C2 → F3-I02 · F3-C3 → F3-I03, F3-I04 · F3-C4 → F3-I08
- F3-C5 → F3-I06, F3-I07 · F3-C6 → F3-I05 · F3-C7 → F3-I09

## Cross-feature cobertos aqui
- **X02 (F1→F3):** participante A e participante B (contas criadas via F1) compram; cada um vê só os seus em F3-I06.
- **X03 (F2→F3):** rascunho de F2 fora da vitrine (F3-I01); após publicar em F2 aparece; após mudar preço em F2, F3-I09.
