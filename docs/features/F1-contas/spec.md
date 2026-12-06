# F1 — Contas e sessões: spec
- Stack: Express + SQLite. Senhas com `crypto.scrypt` (salt aleatório, comparação em tempo constante).
- Sessão: token aleatório de 24 bytes gravado em `sessions`, enviado no cookie `sid` (`HttpOnly; SameSite=Lax; Path=/`).
- Papéis: `participant` (cadastro público) e `organizer` (apenas seed). O cadastro nunca aceita escolher papel.
- Middleware de sessão preenche `req.user`; guards `requireOrganizer`/`requireParticipant` em `src/lib/auth.js`.
- Rotas: `GET/POST /cadastro`, `GET/POST /entrar`, `POST /sair`.
- Seed (`src/seed.js`) é idempotente e roda a cada start.
- Provê: `req.user`, guards, usuários da seed. Consome: nada.
