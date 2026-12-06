const test = require('node:test');
const assert = require('node:assert');
const { validatePurchaseBody } = require('../src/features/05-partner-api/validate');

const ok = { buyerEmail: 'ana@example.com', cardNumber: '4000000000000001' };

test('corpo válido', () => assert.strictEqual(validatePurchaseBody(ok), true));

test('corpo inválido: campos faltando, e-mail ruim, cartão sem 16 dígitos', () => {
  assert.strictEqual(validatePurchaseBody({}), false);
  assert.strictEqual(validatePurchaseBody(null), false);
  assert.strictEqual(validatePurchaseBody({ ...ok, buyerEmail: 'sem-arroba' }), false);
  assert.strictEqual(validatePurchaseBody({ ...ok, cardNumber: '123' }), false);
  assert.strictEqual(validatePurchaseBody({ ...ok, cardNumber: '40000000000000011' }), false);
  assert.strictEqual(validatePurchaseBody({ ...ok, cardNumber: 4000000000000001 }), false);
  assert.strictEqual(validatePurchaseBody({ buyerEmail: ok.buyerEmail }), false);
});
