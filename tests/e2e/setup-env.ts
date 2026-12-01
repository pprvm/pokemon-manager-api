import { getTestDatabaseUrl } from './test-database';

// Roda antes de cada arquivo de teste, antes de qualquer import do src.
// Precisa vir antes do env.ts, que valida as variáveis assim que é importado.
process.env.NODE_ENV = 'test';
process.env.DATABASE_URL = getTestDatabaseUrl();
process.env.JWT_ACCESS_SECRET ??= 'segredo-dos-testes-e2e-com-mais-de-32-caracteres';
process.env.BCRYPT_ROUNDS = '4'; // bcrypt rápido nos testes
process.env.RATE_LIMIT_MAX = '10000';
process.env.AUTH_RATE_LIMIT_MAX = '10000';
