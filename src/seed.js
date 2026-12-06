const { hashPassword } = require('./lib/auth');

// Contas da seed (documentadas no README). Idempotente: só cria o que não existe.
const SEED_USERS = [
  { name: 'Organizador A', email: 'organizador.a@catraca.test', password: 'OrgA@123', role: 'organizer' },
  { name: 'Organizador B', email: 'organizador.b@catraca.test', password: 'OrgB@123', role: 'organizer' },
  { name: 'Participante Seed', email: 'participante@catraca.test', password: 'Part@123', role: 'participant' },
];

function runSeed(db) {
  const exists = db.prepare('SELECT 1 FROM users WHERE email = ?');
  const insert = db.prepare('INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, ?)');
  for (const u of SEED_USERS) {
    if (!exists.get(u.email)) insert.run(u.name, u.email, hashPassword(u.password), u.role);
  }
}

module.exports = { runSeed, SEED_USERS };
