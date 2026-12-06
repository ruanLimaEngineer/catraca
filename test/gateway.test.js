const test = require('node:test');
const assert = require('node:assert');
const { openDb } = require('../src/db');
const { outcomeFor, delayMsFor, resolveDue } = require('../src/features/04-gateway/gateway');

function setup() {
  const db = openDb(':memory:');
  db.prepare("INSERT INTO users (name,email,password_hash,role) VALUES ('Org','o@x.test','x','organizer')").run();
  db.prepare("INSERT INTO events (id,organizer_id,name,location,starts_at,capacity,price_cents,status,created_at) VALUES ('evt_1',1,'E','L',?,5,1000,'published',?)")
    .run(Date.now() + 86400000, Date.now());
  return db;
}
function addTicket(db, id, last4, createdAt) {
  db.prepare(`INSERT INTO tickets (id,event_id,buyer_email,code,status,checked_in,price_cents,card_last4,channel,created_at)
              VALUES (?,'evt_1','a@b.co',?, 'pending',0,1000,?, 'api', ?)`).run(id, id.toUpperCase(), last4, createdAt);
}
const status = (db, id) => db.prepare('SELECT status FROM tickets WHERE id=?').get(id).status;

test('decisão por final do cartão', () => {
  assert.strictEqual(outcomeFor('0001'), 'confirmed');
  assert.strictEqual(outcomeFor('0003'), 'confirmed');
  for (const l of ['0002', '0004', '0009', '1234']) assert.strictEqual(outcomeFor(l), 'declined');
});

test('faixas de atraso: rápidos 2–5 s e lentos 30–40 s', () => {
  for (let i = 0; i < 200; i++) {
    const fast = delayMsFor({ id: `tkt_f${i}`, card_last4: '0001' });
    const slow = delayMsFor({ id: `tkt_s${i}`, card_last4: '0004' });
    assert.ok(fast >= 2000 && fast <= 5000, `rápido fora da faixa: ${fast}`);
    assert.ok(slow >= 30000 && slow <= 40000, `lento fora da faixa: ${slow}`);
  }
});

test('resolveDue resolve só quando o atraso venceu e respeita aprovação/recusa', () => {
  const db = setup();
  const now = Date.now();
  addTicket(db, 'tkt_ok', '0001', now - 10000);
  addTicket(db, 'tkt_no', '0002', now - 10000);
  addTicket(db, 'tkt_new', '0001', now);
  resolveDue(db, now);
  assert.strictEqual(status(db, 'tkt_ok'), 'confirmed');
  assert.strictEqual(status(db, 'tkt_no'), 'declined');
  assert.strictEqual(status(db, 'tkt_new'), 'pending');
});

test('R11: resposta tardia não altera ingresso cancelado ou estornado', () => {
  const db = setup();
  const now = Date.now();
  addTicket(db, 'tkt_c', '0001', now - 60000);
  addTicket(db, 'tkt_r', '0001', now - 60000);
  db.prepare("UPDATE tickets SET status='cancelled' WHERE id='tkt_c'").run();
  db.prepare("UPDATE tickets SET status='refunded' WHERE id='tkt_r'").run();
  assert.strictEqual(resolveDue(db, now), 0);
  assert.strictEqual(status(db, 'tkt_c'), 'cancelled');
  assert.strictEqual(status(db, 'tkt_r'), 'refunded');
});
