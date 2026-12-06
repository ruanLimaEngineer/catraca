const test = require('node:test');
const assert = require('node:assert');
const { openDb } = require('../src/db');
const { purchaseTicket, occupiedSeats } = require('../src/domain/tickets');
const { createEvent, publishEvent, updateEvent, availableSeats, getEvent } = require('../src/domain/events');

function setup(capacity) {
  const db = openDb(':memory:');
  db.prepare("INSERT INTO users (name,email,password_hash,role) VALUES ('Org','o@x.test','x','organizer')").run();
  const id = createEvent(db, 1, { name: 'E', location: 'L', startsAt: Date.now() + 86400000, capacity, priceCents: 1000 });
  return { db, id };
}
const buy = (db, id) => purchaseTicket(db, { eventId: id, buyerEmail: 'a@b.co', cardNumber: '4000000000000001', channel: 'api' });

test('rascunho não aceita compras (R02)', () => {
  const { db, id } = setup(2);
  assert.strictEqual(buy(db, id).error, 'event_not_available');
});

test('R07: 30 compras para lotação 5 resultam em exatamente 5 aceitas', () => {
  const { db, id } = setup(5);
  publishEvent(db, id);
  const results = Array.from({ length: 30 }, () => buy(db, id));
  assert.strictEqual(results.filter((r) => r.ok).length, 5);
  assert.strictEqual(results.filter((r) => r.error === 'sold_out').length, 25);
  assert.strictEqual(occupiedSeats(db, id), 5);
  assert.strictEqual(availableSeats(db, getEvent(db, id)), 0);
});

test('R03: ingresso grava o preço vigente na compra e lotação não cai abaixo das vagas ocupadas', () => {
  const { db, id } = setup(3);
  publishEvent(db, id);
  const first = buy(db, id).ticket;
  const base = { name: 'E', location: 'L', startsAt: Date.now() + 86400000 };
  assert.strictEqual(updateEvent(db, id, { ...base, capacity: 3, priceCents: 1500 }).ok, true);
  const second = buy(db, id).ticket;
  assert.strictEqual(first.price_cents, 1000);
  assert.strictEqual(second.price_cents, 1500);
  assert.strictEqual(updateEvent(db, id, { ...base, capacity: 1, priceCents: 1500 }).error, 'capacity_below_occupied');
});

test('códigos de ingresso são únicos', () => {
  const { db, id } = setup(50);
  publishEvent(db, id);
  const codes = new Set(Array.from({ length: 50 }, () => buy(db, id).ticket.code));
  assert.strictEqual(codes.size, 50);
});
