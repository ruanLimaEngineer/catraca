const { esc, send, formatDateTime } = require('../lib/html');
const { toLocalInput } = require('./events');

const STATUS_EVENT = { draft: 'Rascunho', published: 'Publicado', cancelled: 'Cancelado' };
const priceInput = (cents) => (cents / 100).toFixed(2).replace('.', ',');

// R04: página de gestão do evento (URL própria). Outras features plugam seções
// em ctx.managementSections ({ order, render(ev, ctx, req) => html }).
function renderManagement(ctx, req, res, ev, { status = 200, errors = [], flash = null } = {}) {
  const sections = [...ctx.managementSections]
    .sort((a, b) => a.order - b.order)
    .map((s) => s.render(ev, ctx, req))
    .join('\n');
  const errorsHtml = errors.length ? `<ul class="err">${errors.map((e) => `<li>${esc(e)}</li>`).join('')}</ul>` : '';
  const flashHtml = flash ? `<p class="flash" id="mensagem">${esc(flash)}</p>` : '';
  const base = `/organizador/eventos/${esc(ev.id)}`;

  const editForm =
    ev.status === 'cancelled'
      ? '<p>Evento cancelado: não pode ser editado nem republicado.</p>'
      : `<form method="post" action="${base}/editar">
  <label>Nome <input name="name" value="${esc(ev.name)}" required></label>
  <label>Local <input name="location" value="${esc(ev.location)}" required></label>
  <label>Início <input name="startsAt" type="datetime-local" value="${toLocalInput(ev.starts_at)}" required></label>
  <label>Lotação <input name="capacity" type="number" min="1" value="${ev.capacity}" required></label>
  <label>Preço (R$) <input name="price" value="${priceInput(ev.price_cents)}" required></label>
  <button>Salvar alterações</button>
</form>`;
  const publishForm = ev.status === 'draft' ? `<form method="post" action="${base}/publicar"><button>Publicar evento</button></form>` : '';

  const body = `${flashHtml}${errorsHtml}
<div class="card"><p><b>Status:</b> ${STATUS_EVENT[ev.status]} · <b>Início:</b> ${formatDateTime(ev.starts_at)} · <b>Local:</b> ${esc(ev.location)}</p>
<p><b>ID:</b> ${esc(ev.id)}</p></div>
<h2>Editar</h2>${editForm}${publishForm}
${sections}`;
  return send(req, res, status, `Gestão: ${ev.name}`, body);
}

module.exports = { renderManagement };
