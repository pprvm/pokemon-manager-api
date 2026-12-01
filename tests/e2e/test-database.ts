import 'dotenv/config';

/**
 * Os testes E2E usam um banco separado (por padrão <nome-do-banco>_test, no mesmo
 * servidor do DATABASE_URL), porque cada teste apaga todas as tabelas.
 * Dá pra sobrescrever com DATABASE_URL_TEST.
 */
export function getTestDatabaseUrl(): string {
  if (process.env.DATABASE_URL_TEST) {
    return process.env.DATABASE_URL_TEST;
  }

  const base = process.env.DATABASE_URL;
  if (!base) {
    throw new Error('Defina DATABASE_URL (ou DATABASE_URL_TEST) para rodar os testes E2E');
  }

  const url = new URL(base);
  const dbName = url.pathname.replace('/', '');
  url.pathname = `/${dbName.endsWith('_test') ? dbName : `${dbName}_test`}`;
  return url.toString();
}
