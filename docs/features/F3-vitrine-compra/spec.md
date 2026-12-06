# F3 — Vitrine e compra: spec
- Vitrine `GET /`: eventos `published`, com vagas disponíveis; sem vaga mostra "Ingressos esgotados" no lugar do formulário.
- Compra `POST /eventos/:id/comprar` (só participante): cartão deve ter 16 dígitos (espaços/hífens ignorados) **antes** de criar o ingresso.
- **R07 / concorrência:** `purchaseTicket` (`src/domain/tickets.js`) confere vagas e grava o ingresso na mesma transação de escrita (`BEGIN IMMEDIATE`); o SQLite serializa escritas, então a soma pendentes+confirmados nunca ultrapassa a lotação. O teste `test/purchase.test.js` exercita 30 compras para lotação 5.
- Ingresso nasce `pending`, com código único de 8 caracteres (`UNIQUE` + retry) e preço gravado na compra.
- "Meus ingressos" `GET /meus-ingressos` lista evento, status (rótulo) e código.
- Provê: `purchaseTicket`, vitrine, ingresso `pending`. Consome: F1, F2.
