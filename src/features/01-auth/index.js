const crypto = require('crypto');
const { esc, send } = require('../../lib/html');
const { hashPassword, verifyPassword, parseCookies } = require('../../lib/auth');

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function register(app, ctx) {
  const { db } = ctx;

  // Sessão: preenche req.user a partir do cookie `sid`.
  app.use((req, res, next) => {
    req.user = null;
    const sid = parseCookies(req.headers.cookie).sid;
    if (sid) {
      const row = db
        .prepare('SELECT u.id, u.name, u.email, u.role FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.token = ?')
        .get(sid);
      if (row) req.user = row;
    }
    next();
  });

  function startSession(res, userId) {
    const token = crypto.randomBytes(24).toString('hex');
    db.prepare('INSERT INTO sessions (token, user_id, created_at) VALUES (?, ?, ?)').run(token, userId, Date.now());
    res.setHeader('Set-Cookie', `sid=${token}; HttpOnly; Path=/; SameSite=Lax`);
  }

  const errorsHtml = (errors) => (errors.length ? `<ul class="err">${errors.map((e) => `<li>${esc(e)}</li>`).join('')}</ul>` : '');

  const signupForm = (errors = [], v = {}) => `${errorsHtml(errors)}
<form method="post" action="/cadastro">
  <label>Nome <input name="name" value="${esc(v.name)}" required></label>
  <label>E-mail <input name="email" type="email" value="${esc(v.email)}" required></label>
  <label>Senha <input name="password" type="password" minlength="6" required></label>
  <button>Criar conta</button>
</form>`;

  const loginForm = (errors = [], v = {}) => `${errorsHtml(errors)}
<form method="post" action="/entrar">
  <label>E-mail <input name="email" type="email" value="${esc(v.email)}" required></label>
  <label>Senha <input name="password" type="password" required></label>
  <button>Entrar</button>
</form>`;

  app.get('/cadastro', (req, res) => send(req, res, 200, 'Criar conta', signupForm()));

  // Cadastro público cria SEMPRE participante; organizador só existe via seed.
  app.post('/cadastro', (req, res) => {
    const name = String(req.body.name ?? '').trim();
    const email = String(req.body.email ?? '').trim();
    const password = String(req.body.password ?? '');
    const errors = [];
    if (!name) errors.push('Informe seu nome.');
    if (!EMAIL_RE.test(email)) errors.push('Informe um e-mail válido.');
    if (password.length < 6) errors.push('A senha deve ter pelo menos 6 caracteres.');
    if (!errors.length && db.prepare('SELECT 1 FROM users WHERE email = ?').get(email)) {
      errors.push('Este e-mail já está cadastrado.');
    }
    if (errors.length) return send(req, res, 422, 'Criar conta', signupForm(errors, { name, email }));

    const info = db
      .prepare("INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, 'participant')")
      .run(name, email, hashPassword(password));
    startSession(res, info.lastInsertRowid);
    res.redirect('/');
  });

  app.get('/entrar', (req, res) => send(req, res, 200, 'Entrar', loginForm()));

  app.post('/entrar', (req, res) => {
    const email = String(req.body.email ?? '').trim();
    const password = String(req.body.password ?? '');
    const user = db.prepare('SELECT * FROM users WHERE email = ?').get(email);
    if (!user || !verifyPassword(password, user.password_hash)) {
      return send(req, res, 401, 'Entrar', loginForm(['E-mail ou senha inválidos.'], { email }));
    }
    startSession(res, user.id);
    res.redirect(user.role === 'organizer' ? '/organizador' : '/');
  });

  app.post('/sair', (req, res) => {
    const sid = parseCookies(req.headers.cookie).sid;
    if (sid) db.prepare('DELETE FROM sessions WHERE token = ?').run(sid);
    res.setHeader('Set-Cookie', 'sid=; HttpOnly; Path=/; Max-Age=0; SameSite=Lax');
    res.redirect('/');
  });
}

module.exports = { register };
