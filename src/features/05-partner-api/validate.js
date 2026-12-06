const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Corpo válido: buyerEmail (e-mail) e cardNumber (string com exatamente 16 dígitos).
function validatePurchaseBody(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) return false;
  return (
    typeof body.buyerEmail === 'string' &&
    EMAIL_RE.test(body.buyerEmail) &&
    typeof body.cardNumber === 'string' &&
    /^\d{16}$/.test(body.cardNumber)
  );
}

module.exports = { validatePurchaseBody };
