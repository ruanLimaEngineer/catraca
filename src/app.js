const fs = require('fs');
const path = require('path');
const express = require('express');
const { send } = require('./lib/html');

// Cada feature vive em src/features/NN-nome/index.js e exporta register(app, ctx).
// O app carrega todas em ordem alfabética: isso mantém as features isoladas
// (adicionar uma feature = adicionar uma pasta, sem editar arquivos compartilhados).
function createApp({ db, config }) {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.urlencoded({ extended: false }));

  // Seções que outras features plugam na página de gestão do evento (R04).
  const ctx = { db, config, managementSections: [], timers: [] };

  app.get('/health', (req, res) => res.json({ status: 'ok' }));

  const featuresDir = path.join(__dirname, 'features');
  for (const name of fs.readdirSync(featuresDir).sort()) {
    const entry = path.join(featuresDir, name, 'index.js');
    if (fs.existsSync(entry)) require(entry).register(app, ctx);
  }

  app.use((req, res) => send(req, res, 404, 'Página não encontrada', '<p>Página não encontrada.</p>'));
  app.use((err, req, res, next) => {
    console.error(err);
    send(req, res, 500, 'Erro interno', '<p>Ocorreu um erro inesperado.</p>');
  });

  return { app, ctx };
}

module.exports = { createApp };
