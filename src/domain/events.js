const { randomId } = require('../lib/ids');
const { parsePriceToCents } = require('../lib/money');
const { occupiedSeats } = require('./tickets');
const { send } = require('../lib/html');

const OFFSET_MS = 3 * 3600 * 1000; // fuso fixo -03:00

// "2026-12-05T21:00" (datetime-local) ou ISO completo. Sem fuso => -03:00.
function parseStartsAt(input) {
  const s = String(input ?? '').trim();
  if (!s) return null;
  let iso = s;
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) iso = `${s}T00:00:00-03:00`;
  else if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(s)) iso = `${s}:00-03:00`;
  else if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}$/.test(s)) iso = `${s}-03:00`;
  const t = Date.parse(iso);
  return Number.isNaN(t) ? null : t;
}

const toLocalInput = (ms) => new Date(ms - OFFSET_MS).toISOString().slice(0, 16);
const toPartnerIso = (ms) => new Date(ms - OFFSET_MS).toISOString().replace(/\.\d{3}Z$/, '-03:00');

// R01
function validateEventInput(body, now = Date.now()) {
  const errors = [];
  const name = String(body.name ?? '').trim();
  const location = String(body.location ?? '').trim();
  const startsAt = parseStartsAt(body.startsAt);
  const capStr = String(body.capacity ?? '').trim();
  const priceCents = parsePriceToCents(body.price);

  if (!name) errors.push('Informe o nome do evento.');
  if (!location) errors.push('Informe o local do evento.');
  if (startsAt === null) errors.push('Informe uma data e hora de início válidas.');
  else if (startsAt <= now) errors.push('A data de início precisa estar no futuro.');
  if (!/^\d+$/.test(capStr) || Number(capStr) < 1) errors.push('A lotação deve ser um número inteiro maior ou igual a 1.');
  if (priceCents === null) errors.push('O preço deve ser maior que zero.');

  return { errors, value: { name, location, startsAt, capacity: Number(capStr), priceCents } };
}

const getEvent = (db, id) => db.prepare('SELECT * FROM events WHERE id = ?').get(id);

function createEvent(db, organizerId, v) {
  const id = randomId('evt_', 6);
  db.prepare(
    `INSERT INTO events (id, organizer_id, name, location, starts_at, capacity, price_cents, status, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, 'draft', ?)`
  ).run(id, organizerId, v.name, v.location, v.startsAt, v.capacity, v.priceCents, Date.now());
  return id;
}

// R03: lotação nunca abaixo das vagas ocupadas; preço novo só vale para compras futuras
// (os ingressos já gravam o próprio preço).
function updateEvent(db, eventId, v) {
  const tx = db.transaction(() => {
    const ev = getEvent(db, eventId);
    if (!ev) return { ok: false, error: 'not_found' };
    if (ev.status === 'cancelled') return { ok: false, error: 'cancelled' };
    const occupied = occupiedSeats(db, eventId);
    if (v.capacity < occupied) return { ok: false, error: 'capacity_below_occupied', occupied };
    db.prepare('UPDATE events SET name=?, location=?, starts_at=?, capacity=?, price_cents=? WHERE id=?').run(
      v.name, v.location, v.startsAt, v.capacity, v.priceCents, eventId
    );
    return { ok: true };
  });
  return tx.immediate();
}

// R02: só rascunho pode ser publicado (cancelado é irreversível, R11).
const publishEvent = (db, eventId) =>
  db.prepare("UPDATE events SET status='published' WHERE id=? AND status='draft'").run(eventId).changes > 0;

// R05: em evento cancelado, zero.
function availableSeats(db, ev) {
  if (ev.status === 'cancelled') return 0;
  return Math.max(0, ev.capacity - occupiedSeats(db, ev.id));
}

// R13: devolve o evento só se pertencer ao organizador logado; senão responde 404 sem dados.
function loadOwnedEvent(req, res, db) {
  const ev = getEvent(db, req.params.id);
  if (!ev || ev.organizer_id !== req.user.id) {
    send(req, res, 404, 'Evento não encontrado', '<p>Evento não encontrado.</p>');
    return null;
  }
  return ev;
}

module.exports = {
  parseStartsAt, toLocalInput, toPartnerIso, validateEventInput, getEvent,
  createEvent, updateEvent, publishEvent, availableSeats, loadOwnedEvent,
};
