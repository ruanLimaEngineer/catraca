const { resolveDue } = require('./gateway');

const POLL_MS = 250;

function register(app, ctx) {
  if (ctx.config.disableGateway) return;
  const timer = setInterval(() => {
    try {
      resolveDue(ctx.db, Date.now(), ctx.config.gatewayDelayScale);
    } catch (e) {
      console.error('gateway:', e);
    }
  }, POLL_MS);
  timer.unref();
  ctx.timers.push(timer);
}

module.exports = { register };
