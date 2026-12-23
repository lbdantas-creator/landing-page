'use strict';
const { createApp } = require('./app');
const { createPool } = require('./db');
const { initDatabase } = require('./schema');

async function main() {
  const pool = createPool();
  await initDatabase(pool, process.env);
  const app = createApp({ pool, env: process.env });
  const port = Number(process.env.PORT || 3000);
  app.listen(port, () => {
    console.log(`Valis área do cliente: API ouvindo na porta ${port}`);
  });
}

main().catch((err) => {
  console.error('Falha ao iniciar o servidor:', err.message);
  process.exit(1);
});
