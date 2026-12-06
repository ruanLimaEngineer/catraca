const test = require('node:test');
const assert = require('node:assert');
const { validateEventInput, parseStartsAt, toPartnerIso } = require('../src/domain/events');

const valid = { name: 'Jazz', location: 'Bar', startsAt: '2030-12-05T21:00', capacity: '10', price: '100' };

test('R01: evento válido passa', () => {
  const { errors, value } = validateEventInput(valid, Date.parse('2030-01-01T00:00:00Z'));
  assert.deepStrictEqual(errors, []);
  assert.strictEqual(value.capacity, 10);
  assert.strictEqual(value.priceCents, 10000);
});

test('R01: data no passado é rejeitada', () => {
  const { errors } = validateEventInput({ ...valid, startsAt: '2020-01-01T10:00' }, Date.parse('2030-01-01T00:00:00Z'));
  assert.ok(errors.some((e) => e.includes('futuro')));
});

test('R01: lotação < 1 e preço <= 0 são rejeitados', () => {
  const { errors } = validateEventInput({ ...valid, capacity: '0', price: '0' }, Date.parse('2030-01-01T00:00:00Z'));
  assert.strictEqual(errors.length, 2);
});

test('data é interpretada em -03:00 e exibida no formato da API de parceiros', () => {
  const ms = parseStartsAt('2030-12-05T21:00');
  assert.strictEqual(ms, Date.parse('2030-12-05T21:00:00-03:00'));
  assert.strictEqual(toPartnerIso(ms), '2030-12-05T21:00:00-03:00');
});
