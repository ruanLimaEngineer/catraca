const MESSAGES = {
  invalid: 'Ingresso inválido para este evento',
  cancelled: 'Evento cancelado',
  notConfirmed: 'Ingresso não confirmado',
  used: 'Ingresso já utilizado',
  ok: 'Entrada liberada',
};

// R10: a PRIMEIRA situação verdadeira, nesta ordem, define a mensagem.
function decideCheckin({ ticket, event }) {
  if (!ticket || ticket.event_id !== event.id) return { message: MESSAGES.invalid, mark: false };
  if (event.status === 'cancelled') return { message: MESSAGES.cancelled, mark: false };
  if (ticket.status !== 'confirmed') return { message: MESSAGES.notConfirmed, mark: false };
  if (ticket.checked_in) return { message: MESSAGES.used, mark: false };
  return { message: MESSAGES.ok, mark: true };
}

module.exports = { MESSAGES, decideCheckin };
