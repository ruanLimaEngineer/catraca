const { esc } = require('../../lib/html');
const { formatBRL } = require('../../lib/money');
const { availableSeats } = require('../../domain/events');

// R12: números do painel (vendas da vitrine e da API).
function getPanel(db, ev) {
  const count = (where) => db.prepare(`SELECT COUNT(*) AS n FROM tickets WHERE event_id = ? AND ${where}`).get(ev.id).n;
  const revenue = db
    .prepare("SELECT COALESCE(SUM(price_cents), 0) AS total FROM tickets WHERE event_id = ? AND status = 'confirmed'")
    .get(ev.id).total;
  return {
    confirmed: count("status = 'confirmed'"),
    pending: count("status = 'pending'"),
    checkins: count("status = 'confirmed' AND checked_in = 1"),
    available: availableSeats(db, ev),
    revenueCents: revenue,
    refunded: count("status = 'refunded'"),
  };
}

function renderPanel(p) {
  const rows = [
    ['Confirmados', p.confirmed],
    ['Pendentes', p.pending],
    ['Check-ins', p.checkins],
    ['Vagas disponíveis', p.available],
    ['Receita', formatBRL(p.revenueCents)],
    ['Estornados', p.refunded],
  ];
  return `<h2>Painel</h2><table id="painel"><tbody>${rows
    .map(([k, v]) => `<tr><th>${esc(k)}</th><td>${esc(v)}</td></tr>`)
    .join('')}</tbody></table>`;
}

module.exports = { getPanel, renderPanel };
