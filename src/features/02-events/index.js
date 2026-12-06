const { esc, send, formatDateTime } = require('../../lib/html');
const { formatBRL } = require('../../lib/money');
const { requireOrganizer } = require('../../lib/auth');
const {
  validateEventInput, createEvent, updateEvent, publishEvent, loadOwnedEvent,
} = require('../../domain/events');
const { renderManagement } = require('../../domain/management');

const STATUS_EVENT = { draft: 'Rascunho', published: 'Publicado', cancelled: 'Cancelado' };

function register(app, ctx) {
  const { db } = ctx;

  function listPage(req, res, { status = 200, errors = [], values = {} } = {}) {
    const events = db.prepare('SELECT * FROM events WHERE organizer_id = ? ORDER BY starts_at').all(req.user.id);
    const rows = events
      .map(
        (e) => `<tr><td><a href="/organizador/eventos/${esc(e.id)}">${esc(e.name)}</a></td><td>${formatDateTime(e.starts_at)}</td>
<td>${STATUS_EVENT[e.status]}</td><td>${e.capacity}</td><td>${formatBRL(e.price_cents)}</td></tr>`
      )
      .join('');
    const errorsHtml = errors.length ? `<ul class="err">${errors.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>` : '';
    const body = `<h2>Meus eventos</h2>
<table><thead><tr><th>Evento</th><th>Início</th><th>Status</th><th>Lotação</th><th>Preço</th></tr></thead><tbody>${
      rows || '<tr><td colspan="5">Nenhum evento ainda.</td></tr>'
    }</tbody></table>
<h2>Novo evento</h2>${errorsHtml}
<form method="post" action="/organizador/eventos">
  <label>Nome <input name="name" value="${esc(values.name)}" required></label>
  <label>Local <input name="location" value="${esc(values.location)}" required></label>
  <label>Início <input name="startsAt" type="datetime-local" value="${esc(values.startsAt)}" required></label>
  <label>Lotação <input name="capacity" type="number" min="1" value="${esc(values.capacity)}" required></label>
  <label>Preço (R$) <input name="price" value="${esc(values.price)}" required></label>
  <button>Criar evento (rascunho)</button>
</form>`;
    return send(req, res, status, 'Área do organizador', body);
  }

  app.get('/organizador', requireOrganizer, (req, res) => listPage(req, res));

  app.post('/organizador/eventos', requireOrganizer, (req, res) => {
    const { errors, value } = validateEventInput(req.body);
    if (errors.length) return listPage(req, res, { status: 422, errors, values: req.body });
    const id = createEvent(db, req.user.id, value);
    res.redirect(`/organizador/eventos/${id}`);
  });

  app.get('/organizador/eventos/:id', requireOrganizer, (req, res) => {
    const ev = loadOwnedEvent(req, res, db);
    if (ev) renderManagement(ctx, req, res, ev);
  });

  app.post('/organizador/eventos/:id/editar', requireOrganizer, (req, res) => {
    const ev = loadOwnedEvent(req, res, db);
    if (!ev) return;
    if (ev.status === 'cancelled') {
      return renderManagement(ctx, req, res, ev, { status: 409, errors: ['Evento cancelado não pode ser editado.'] });
    }
    const { errors, value } = validateEventInput(req.body);
    if (errors.length) return renderManagement(ctx, req, res, ev, { status: 422, errors });
    const result = updateEvent(db, ev.id, value);
    if (!result.ok) {
      const msg =
        result.error === 'capacity_below_occupied'
          ? `A lotação não pode ser menor que as vagas ocupadas (${result.occupied}).`
          : 'Evento cancelado não pode ser editado.';
      return renderManagement(ctx, req, res, ev, { status: result.error === 'cancelled' ? 409 : 422, errors: [msg] });
    }
    res.redirect(`/organizador/eventos/${ev.id}`);
  });

  app.post('/organizador/eventos/:id/publicar', requireOrganizer, (req, res) => {
    const ev = loadOwnedEvent(req, res, db);
    if (!ev) return;
    if (ev.status === 'cancelled') {
      return renderManagement(ctx, req, res, ev, { status: 409, errors: ['Evento cancelado não pode ser republicado.'] });
    }
    publishEvent(db, ev.id);
    res.redirect(`/organizador/eventos/${ev.id}`);
  });
}

module.exports = { register };
