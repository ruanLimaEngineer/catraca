# F2 — contrato de avaliação
Pré-requisitos: app no ar; logado como organizador A (cookie `sid`).

| Item | Verificação | Esperado |
|---|---|---|
| F2-I01 | Criar evento (lotação 2, R$ 100,00, data futura) em `/organizador` | redireciona para a página de gestão; status Rascunho |
| F2-I02 | Criar evento com data de ontem | 422 com erro de data futura; evento não criado |
| F2-I03 | Editar evento com data no passado | 422; dados inalterados |
| F2-I04 | Publicar o evento | status Publicado |
| F2-I05 | Com 2 ingressos ocupados, editar lotação para 1 | 422 (lotação abaixo das vagas ocupadas) |
| F2-I06 | Editar lotação para 3 e preço para R$ 150,00 | aceito |
| F2-I07 | URL `/organizador/eventos/{id}` abre a gestão do dono | 200 com detalhes |
| F2-I08 | Organizador B abre a URL do evento de A | 404 sem nome, números ou ingressos |
| F2-I09 | Lista `/organizador` do organizador B | não mostra eventos de A |
| F2-I10 | Evento cancelado: `POST .../editar` e `POST .../publicar` | 409; evento inalterado; página sem formulário de edição |
| F2-I11 | Criar evento com lotação 0 ou preço 0 | 422 |

## Mapeamento critério → itens
- F2-C1 → F2-I01, F2-I11 · F2-C2 → F2-I02, F2-I03 · F2-C3 → F2-I04 · F2-C4 → F2-I05, F2-I06
- F2-C5 → F2-I07 · F2-C6 → F2-I08, F2-I09 · F2-C7 → F2-I10

## Cross-feature cobertos aqui
- **X01 (F1→F2):** logar como A (F1), criar evento (F2-I01); logar como B (F1) e executar F2-I08/F2-I09 → B não vê o evento.
