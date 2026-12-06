const fs = require('fs');
const path = require('path');
const config = require('./config');
const { openDb } = require('./db');
const { runSeed } = require('./seed');
const { createApp } = require('./app');

fs.mkdirSync(path.dirname(config.dbPath), { recursive: true });
const db = openDb(config.dbPath);
runSeed(db);

const { app } = createApp({ db, config });
app.listen(config.port, () => console.log(`Catraca ouvindo na porta ${config.port}`));
