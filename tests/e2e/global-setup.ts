import { execSync } from 'node:child_process';
import { Client } from 'pg';
import { getTestDatabaseUrl } from './test-database';

async function ensureDatabaseExists(databaseUrl: string) {
  const url = new URL(databaseUrl);
  const dbName = url.pathname.replace('/', '');

  // conecta no banco "postgres" (sempre existe) para poder criar o de teste
  url.pathname = '/postgres';
  url.search = '';
  const client = new Client({ connectionString: url.toString() });
  await client.connect();
  try {
    const exists = await client.query('SELECT 1 FROM pg_database WHERE datname = $1', [dbName]);
    if (exists.rowCount === 0) {
      await client.query(`CREATE DATABASE "${dbName.replace(/"/g, '')}"`);
      console.info(`Banco de teste "${dbName}" criado`);
    }
  } finally {
    await client.end();
  }
}

export default async function setup() {
  const databaseUrl = getTestDatabaseUrl();
  await ensureDatabaseExists(databaseUrl);

  // E2E_SKIP_MIGRATE=true quando as migrations já foram aplicadas por fora
  if (process.env.E2E_SKIP_MIGRATE !== 'true') {
    execSync('npx prisma migrate deploy', {
      stdio: 'inherit',
      env: { ...process.env, DATABASE_URL: databaseUrl },
    });
  }
}
