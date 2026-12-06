const { esc, send, formatDateTime, STATUS_LABEL } = require('../../lib/html');
const { formatBRL } = require('../../lib/money');
const { requireParticipant } = require('../../lib/auth');
const { availableSeats } = require('../../domain/events');
const { purchaseTicket } = require('../../domain/tickets');

function register(app, ctx) {
  const { db } = ctx;

  function purchaseBlock(req, ev, seats) {
    if (seats <= 0) return '<p><b>Ingressos esgotados</b></p>';
    if (!req.user) return '<p><a href="/entrar">Entre</a> ou <a href="/cadastro">crie uma conta</a> para comprar.</p>';
    if (req.user.role !== 'participant') return '<p>Apenas participantes compram ingressos.</p>';
    return `<form method="post" action="/eventos/${esc(ev.id)}/comprar">
  <label>Número do cartão (16 dígitos) <input name="cardNumber" inputmode="numeric" required></label>
  <button>Comprar ingresso</button>
</form>`;
  }

  // R02: vitrine só com eventos publicados e não cancelados.
  app.get('/', (req, res) => {
    const events = db.prepare("SELECT * FROM events WHERE status = 'published' ORDER BY starts_at").all();
    const cards = events
      .map((ev) => {
        const seats = availableSeats(db, ev);
        return `<div class="card"><h2>${esc(ev.name)}</h2>
<p>${formatDateTime(ev.starts_at)} · ${esc(ev.location)} · ${formatBRL(ev.price_cents)}</p>
<p>Vagas disponíveis: ${seats}</p>${purchaseBlock(req, ev, seats)}</div>`;
      })
      .join('');
    send(req, res, 200, 'Eventos', cards || '<p>Nenhum evento à venda no momento.</p>');
  });

  app.post('/eventos/:id/comprar', requireParticipant, (req, res) => {
    const card = String(req.body.cardNumber ?? '').replace(/[\s-]/g, '');
    if (!/^\d{16}$/.test(card)) {
      return send(req, res, 422, 'Compra rejeitada', '<p class="err">O número do cartão deve ter 16 dígitos.</p><p><a href="/">Voltar</a></p>');
    }
    const result = purchaseTicket(db, {
      eventId: req.params.id,
      buyerEmail: req.user.email,
      userId: req.user.id,
      cardNumber: card,
      channel: 'web',
    });
    if (!result.ok) {
      if (result.error === 'sold_out') {
        return send(req, res, 409, 'Ingressos esgotados', '<p><b>Ingressos esgotados</b></p><p><a href="/">Voltar à vitrine</a></p>');
      }
      return send(req, res, 404, 'Evento indisponível', '<p>Este evento não está disponível para compra.</p>');
    }
    res.redirect('/meus-ingressos');
  });

  app.get('/meus-ingressos', requireParticipant, (req, res) => {
    const rows = db
      .prepare(
        `SELECT t.code, t.status, t.checked_in, e.name FROM tickets t JOIN events e ON e.id = t.event_id
         WHERE t.user_id = ? ORDER BY t.created_at DESC`
      )
      .all(req.user.id)
      .map(
        (t) => `<tr><td>${esc(t.name)}</td><td>${STATUS_LABEL[t.status]}${t.checked_in ? ' (check-in feito)' : ''}</td><td><code>${esc(t.code)}</code></td></tr>`
      )
      .join('');
    send(
      req, res, 200, 'Meus ingressos',
      `<table><thead><tr><th>Evento</th><th>Status</th><th>Código</th></tr></thead><tbody>${
        rows || '<tr><td colspan="3">Você ainda não comprou ingressos.</td></tr>'
      }</tbody></table>`
    );
  });
}

module.exports = { register };
