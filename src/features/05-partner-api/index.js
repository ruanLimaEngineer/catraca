const crypto = require('crypto');
const express = require('express');
const { validatePurchaseBody } = require('./validate');
const { purchaseTicket } = require('../../domain/tickets');
const { availableSeats, toPartnerIso } = require('../../domain/events');

function keyMatches(given, expected) {
  const a = Buffer.from(String(given ?? ''));
  const b = Buffer.from(String(expected));
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

function register(app, ctx) {
  const { db, config } = ctx;
  const router = express.Router();

  // 1) chave (401) antes de qualquer outra coisa, inclusive do parse do corpo.
  router.use((req, res, next) => {
    if (!keyMatches(req.get('X-Api-Key'), config.partnerApiKey)) return res.status(401).json({ error: 'unauthorized' });
    next();
  });
  router.use(express.json({ limit: '16kb' }));

  router.get('/events', (req, res) => {
    const events = db.prepare("SELECT * FROM events WHERE status = 'published' ORDER BY starts_at").all();
    res.json(
      events.map((ev) => ({
        id: ev.id,
        name: ev.name,
        startsAt: toPartnerIso(ev.starts_at),
        priceCents: ev.price_cents,
        availableSeats: availableSeats(db, ev),
      }))
    );
  });

  // Ordem dos erros: 422 (corpo) -> 404 (evento) -> 409 (vaga).
  router.post('/events/:eventId/purchases', (req, res) => {
    if (!validatePurchaseBody(req.body)) return res.status(422).json({ error: 'invalid_request' });
    const result = purchaseTicket(db, {
      eventId: req.params.eventId,
      buyerEmail: req.body.buyerEmail,
      cardNumber: req.body.cardNumber,
      channel: 'api',
    });
    if (!result.ok) {
      return res.status(result.error === 'sold_out' ? 409 : 404).json({ error: result.error });
    }
    res.status(202).json({ ticketId: result.ticket.id, code: result.ticket.code, status: 'pending' });
  });

  router.get('/tickets/:ticketId', (req, res) => {
    const t = db.prepare('SELECT * FROM tickets WHERE id = ?').get(req.params.ticketId);
    if (!t) return res.status(404).json({ error: 'ticket_not_found' });
    res.json({ ticketId: t.id, code: t.code, eventId: t.event_id, status: t.status, checkedIn: Boolean(t.checked_in) });
  });

  // JSON malformado ou grande demais = corpo inválido.
  router.use((err, req, res, next) => {
    if (err && (err.type === 'entity.parse.failed' || err.type === 'entity.too.large')) {
      return res.status(422).json({ error: 'invalid_request' });
    }
    next(err);
  });

  app.use('/api/partner', router);
}

module.exports = { register };
