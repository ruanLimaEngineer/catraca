const crypto = require('crypto');

// Final do cartão -> decisão. Finais 0001 e 0003 aprovam; todos os demais recusam.
const APPROVED = new Set(['0001', '0003']);
// Finais com resposta lenta (30–40 s); os demais respondem em 2–5 s.
const SLOW = new Set(['0003', '0004']);

const outcomeFor = (last4) => (APPROVED.has(last4) ? 'confirmed' : 'declined');

// Fração determinística em [0,1) derivada do id do ingresso (atraso estável entre reinícios).
function fraction(id) {
  return crypto.createHash('sha256').update(String(id)).digest().readUInt32BE(0) / 0xffffffff;
}

// Rápidos: 2,0–4,2 s (margem para o poller de 250 ms ficar ≤ 5 s). Lentos: 30–38 s.
function delayMsFor(ticket, scale = 1) {
  const f = fraction(ticket.id);
  const base = SLOW.has(ticket.card_last4) ? 30000 + f * 8000 : 2000 + f * 2200;
  return Math.round(base * scale);
}

// Resolve os ingressos pendentes cujo atraso venceu. A transição é CONDICIONAL
// (WHERE status='pending'): se o evento foi cancelado, o ingresso já não está pendente
// e a resposta tardia do gateway não altera nada (R11).
function resolveDue(db, now = Date.now(), scale = 1) {
  const pending = db.prepare("SELECT id, card_last4, created_at FROM tickets WHERE status = 'pending'").all();
  const update = db.prepare("UPDATE tickets SET status = ? WHERE id = ? AND status = 'pending'");
  let changed = 0;
  for (const t of pending) {
    if (now - t.created_at >= delayMsFor(t, scale)) changed += update.run(outcomeFor(t.card_last4), t.id).changes;
  }
  return changed;
}

module.exports = { outcomeFor, delayMsFor, resolveDue };
