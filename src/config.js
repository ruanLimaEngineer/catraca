const path = require('path');

module.exports = {
  port: Number(process.env.PORT || 3000),
  dbPath: process.env.DB_PATH || path.join(__dirname, '..', 'data', 'catraca.db'),
  // Chave de parceiro de DESENVOLVIMENTO (documentada no README); sobrescreva via env em outros ambientes.
  partnerApiKey: process.env.PARTNER_API_KEY || 'catraca-partner-key-dev',
  // 1 = tempos reais do gateway simulado; use um valor menor só em ambiente de desenvolvimento.
  gatewayDelayScale: Number(process.env.GATEWAY_DELAY_SCALE || 1),
  disableGateway: process.env.DISABLE_GATEWAY === '1',
};
