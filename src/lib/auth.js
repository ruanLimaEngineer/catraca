const crypto = require('crypto');
const { send } = require('./html');

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 32).toString('hex');
  return `${salt}:${hash}`;
}

function verifyPassword(password, stored) {
  const [salt, hash] = String(stored).split(':');
  if (!salt || !hash) return false;
  const candidate = crypto.scryptSync(password, salt, 32);
  const expected = Buffer.from(hash, 'hex');
  return candidate.length === expected.length && crypto.timingSafeEqual(candidate, expected);
}

function parseCookies(header = '') {
  const out = {};
  for (const part of header.split(';')) {
    const i = part.indexOf('=');
    if (i > 0) out[part.slice(0, i).trim()] = decodeURIComponent(part.slice(i + 1).trim());
  }
  return out;
}

function requireOrganizer(req, res, next) {
  if (!req.user) return res.redirect('/entrar');
  if (req.user.role !== 'organizer') {
    return send(req, res, 403, 'Acesso negado', '<p>Esta área é exclusiva de organizadores.</p>');
  }
  next();
}

function requireParticipant(req, res, next) {
  if (!req.user) return res.redirect('/entrar');
  if (req.user.role !== 'participant') {
    return send(req, res, 403, 'Acesso negado', '<p>Esta ação é exclusiva de participantes.</p>');
  }
  next();
}

module.exports = { hashPassword, verifyPassword, parseCookies, requireOrganizer, requireParticipant };
