/**
 * Conecta ao Postgres (banco `postgres`) e cria DATABASE_NAME se ainda não existir.
 * Uso: npm run db:ensure  (com .env carregado; DATABASE_HOST=localhost para dev local)
 */
require('dotenv').config();

const { Client } = require('pg');

const name = process.env.DATABASE_NAME || 'agilbarber';
if (!/^[a-zA-Z0-9_]+$/.test(name)) {
  console.error('DATABASE_NAME inválido.');
  process.exit(1);
}

async function main() {
  const client = new Client({
    host: process.env.DATABASE_HOST || 'localhost',
    port: Number(process.env.DATABASE_PORT || 5432),
    user: process.env.DATABASE_USER || 'postgres',
    password: process.env.DATABASE_PASSWORD || 'postgres',
    database: 'postgres',
  });
  await client.connect();
  const { rows } = await client.query(
    'SELECT 1 AS ok FROM pg_database WHERE datname = $1',
    [name],
  );
  if (rows.length === 0) {
    await client.query(`CREATE DATABASE "${name}"`);
    console.log(`Banco "${name}" criado.`);
  } else {
    console.log(`Banco "${name}" já existe.`);
  }
  await client.end();
}

main().catch((err) => {
  console.error(err.message || err);
  process.exit(1);
});
