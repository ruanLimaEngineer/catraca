const STATUS_LABEL = {
  pending: 'pendente',
  confirmed: 'confirmado',
  declined: 'recusado',
  cancelled: 'cancelado',
  refunded: 'estornado',
};

function esc(v) {
  return String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

// Data/hora exibida no fuso fixo -03:00 (São Paulo).
function formatDateTime(ms) {
  const iso = new Date(ms - 3 * 3600 * 1000).toISOString();
  return `${iso.slice(8, 10)}/${iso.slice(5, 7)}/${iso.slice(0, 4)} ${iso.slice(11, 16)}`;
}

function nav(user) {
  const links = ['<a href="/">Vitrine</a>'];
  if (!user) links.push('<a href="/entrar">Entrar</a>', '<a href="/cadastro">Criar conta</a>');
  else {
    if (user.role === 'participant') links.push('<a href="/meus-ingressos">Meus ingressos</a>');
    if (user.role === 'organizer') links.push('<a href="/organizador">Área do organizador</a>');
    links.push(`<form method="post" action="/sair" style="display:inline"><span>${esc(user.name)}</span> <button>Sair</button></form>`);
  }
  return `<nav>${links.join(' | ')}</nav>`;
}

function layout(title, user, body) {
  return `<!DOCTYPE html>
<html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)} - Catraca</title>
<style>body{font-family:system-ui,sans-serif;max-width:860px;margin:24px auto;padding:0 16px;color:#222}
nav{margin-bottom:20px;padding-bottom:10px;border-bottom:1px solid #ddd}table{border-collapse:collapse;width:100%}
th,td{border:1px solid #ddd;padding:6px 10px;text-align:left}.err{color:#b00020}.flash{padding:8px 12px;background:#eef;border:1px solid #99c}
.card{border:1px solid #ddd;border-radius:6px;padding:12px;margin:12px 0}label{display:block;margin:6px 0}</style></head>
<body>${nav(user)}<h1>${esc(title)}</h1>${body}</body></html>`;
}

function send(req, res, status, title, body) {
  res.status(status).type('html').send(layout(title, req.user, body));
}

module.exports = { STATUS_LABEL, esc, formatDateTime, layout, send };
