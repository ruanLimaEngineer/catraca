const test = require('node:test');
const assert = require('node:assert');
const { decideCheckin, MESSAGES } = require('../src/features/06-checkin-panel/checkin');

const event = { id: 'evt_1', status: 'published' };
const ticket = (over = {}) => ({ id: 't', event_id: 'evt_1', status: 'confirmed', checked_in: 0, ...over });

test('ordem das mensagens do R10', () => {
  assert.deepStrictEqual(decideCheckin({ ticket: null, event }), { message: MESSAGES.invalid, mark: false });
  assert.strictEqual(decideCheckin({ ticket: ticket({ event_id: 'evt_2' }), event }).message, 'Ingresso inválido para este evento');
  assert.strictEqual(decideCheckin({ ticket: ticket(), event: { ...event, status: 'cancelled' } }).message, 'Evento cancelado');
  assert.strictEqual(decideCheckin({ ticket: ticket({ status: 'pending' }), event }).message, 'Ingresso não confirmado');
  assert.strictEqual(decideCheckin({ ticket: ticket({ checked_in: 1 }), event }).message, 'Ingresso já utilizado');
  assert.deepStrictEqual(decideCheckin({ ticket: ticket(), event }), { message: 'Entrada liberada', mark: true });
});

test('inválido vence cancelado; cancelado vence não confirmado', () => {
  const cancelled = { ...event, status: 'cancelled' };
  assert.strictEqual(decideCheckin({ ticket: null, event: cancelled }).message, 'Ingresso inválido para este evento');
  assert.strictEqual(decideCheckin({ ticket: ticket({ status: 'refunded' }), event: cancelled }).message, 'Evento cancelado');
});
