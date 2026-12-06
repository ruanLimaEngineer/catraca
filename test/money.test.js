const test = require('node:test');
const assert = require('node:assert');
const { formatBRL, parsePriceToCents } = require('../src/lib/money');

test('formatBRL formata em reais', () => {
  assert.strictEqual(formatBRL(35000), 'R$ 350,00');
  assert.strictEqual(formatBRL(0), 'R$ 0,00');
  assert.strictEqual(formatBRL(123456), 'R$ 1.234,56');
});

test('parsePriceToCents aceita formatos comuns e rejeita zero/inválidos', () => {
  assert.strictEqual(parsePriceToCents('100'), 10000);
  assert.strictEqual(parsePriceToCents('150,00'), 15000);
  assert.strictEqual(parsePriceToCents('R$ 1.000,50'), 100050);
  assert.strictEqual(parsePriceToCents('0'), null);
  assert.strictEqual(parsePriceToCents('abc'), null);
  assert.strictEqual(parsePriceToCents(''), null);
});
