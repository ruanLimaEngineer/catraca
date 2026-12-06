const { randomId, ticketCode } = require('../lib/ids');

// R05: vagas ocupadas = pendentes + confirmados.
function occupiedSeats(db, eventId) {
  return db
    .prepare("SELECT COUNT(*) AS n FROM tickets WHERE event_id = ? AND status IN ('pending','confirmed')")
    .get(eventId).n;
}

// R07: a verificação de vaga e a gravação do ingresso acontecem DENTRO de uma
// única transação de escrita (BEGIN IMMEDIATE) do SQLite, que serializa as
// escritas. Não existe janela entre "conferir" e "gravar".
function purchaseTicket(db, { eventId, buyerEmail, userId = null, cardNumber, channel }) {
  const tx = db.transaction(() => {
    const ev = db.prepare('SELECT * FROM events WHERE id = ?').get(eventId);
    if (!ev || ev.status !== 'published') return { ok: false, error: 'event_not_available' };
    if (occupiedSeats(db, eventId) >= ev.capacity) return { ok: false, error: 'sold_out' };

    const insert = db.prepare(
      `INSERT INTO tickets (id, event_id, user_id, buyer_email, code, status, checked_in, price_cents, card_last4, channel, created_at)
       VALUES (?, ?, ?, ?, ?, 'pending', 0, ?, ?, ?, ?)`
    );
    for (let i = 0; i < 20; i++) {
      const id = randomId('tkt_', 6);
      try {
        // R03: o preço é gravado no momento da compra (snapshot).
        insert.run(id, eventId, userId, buyerEmail, ticketCode(), ev.price_cents, String(cardNumber).slice(-4), channel, Date.now());
        return { ok: true, ticket: db.prepare('SELECT * FROM tickets WHERE id = ?').get(id) };
      } catch (e) {
        if (!String(e.code).startsWith('SQLITE_CONSTRAINT')) throw e; // colisão de id/código: tenta de novo
      }
    }
    throw new Error('não foi possível gerar um código de ingresso único');
  });
  return tx.immediate();
}

module.exports = { occupiedSeats, purchaseTicket };
