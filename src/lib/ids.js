const crypto = require('crypto');

const ID_ALPHABET = 'abcdefghjkmnpqrstuvwxyz23456789';
const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

function pick(alphabet, len) {
  let s = '';
  for (let i = 0; i < len; i++) s += alphabet[crypto.randomInt(alphabet.length)];
  return s;
}

const randomId = (prefix, len = 6) => prefix + pick(ID_ALPHABET, len);
const ticketCode = () => pick(CODE_ALPHABET, 8);

module.exports = { randomId, ticketCode };
