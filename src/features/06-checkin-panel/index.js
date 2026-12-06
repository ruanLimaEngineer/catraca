const { esc } = require('../../lib/html');
const { requireOrganizer } = require('../../lib/auth');
const { loadOwnedEvent } = require('../../domain/events');
const { renderManagement } = require('../../domain/management');
const { decideCheckin } = require('./checkin');
const { getPanel, renderPanel } = require('./panel');

function register(app, ctx) {
  const { db } = ctx;

  // Seções plugadas na página de gestão (F2).
  ctx.managementSections.push(
    { order: 10, render: (ev) => renderPanel(getPanel(db, ev)) },
    {
      order: 20,
      render: (ev) => `<h2>Check-in</h2>
<form method="post" action="/organizador/eventos/${esc(ev.id)}/checkin">
  <label>Código do ingresso <input name="code" autocomplete="off" required></label>
  <button>Fazer check-in</button>
</form>`,
    },
    {
      order: 30,
      render: (ev) =>
        ev.status === 'published'
          ? `<h2>Cancelamento</h2><p>O cancelamento é irreversível: o evento sai da vitrine, os ingressos confirmados são estornados e os pendentes cancelados.</p>
<form method="post" action="/organizador/eventos/${esc(ev.id)}/cancelar"><button>Cancelar evento</button></form>`
          : '',
    }
  );

  app.post('/organizador/eventos/:id/checkin', requireOrganizer, (req, res) => {
    const ev = loadOwnedEvent(req, res, db);
    if (!ev) return;
    const code = String(req.body.code ?? '').trim().toUpperCase();
    const ticket = db.prepare('SELECT * FROM tickets WHERE code = ?').get(code);
    let { message, mark } = decideCheckin({ ticket, event: ev });
    if (mark) {
      // Condicional: duas leituras simultâneas do mesmo código não liberam duas entradas.
      const changed = db
        .prepare("UPDATE tickets SET checked_in = 1 WHERE id = ? AND checked_in = 0 AND status = 'confirmed'")
        .run(ticket.id).changes;
      if (changed === 0) message = 'Ingresso já utilizado';
    }
    renderManagement(ctx, req, res, ev, { flash: message });
  });

  // R11: cancelamento irreversível, tudo em UMA transação.
  app.post('/organizador/eventos/:id/cancelar', requireOrganizer, (req, res) => {
    const ev = loadOwnedEvent(req, res, db);
    if (!ev) return;
    if (ev.status === 'cancelled') return res.redirect(`/organizador/eventos/${ev.id}`);
    if (ev.status !== 'published') {
      return renderManagement(ctx, req, res, ev, { status: 409, errors: ['Só é possível cancelar eventos publicados.'] });
    }
    db.transaction(() => {
      db.prepare("UPDATE events SET status = 'cancelled' WHERE id = ? AND status = 'published'").run(ev.id);
      db.prepare("UPDATE tickets SET status = 'refunded' WHERE event_id = ? AND status = 'confirmed'").run(ev.id);
      db.prepare("UPDATE tickets SET status = 'cancelled' WHERE event_id = ? AND status = 'pending'").run(ev.id);
    }).immediate();
    res.redirect(`/organizador/eventos/${ev.id}`);
  });
}

module.exports = { register };
