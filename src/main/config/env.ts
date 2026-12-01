import 'dotenv/config';
import { z } from 'zod';

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(3333),

  DATABASE_URL: z
    .string({ error: 'DATABASE_URL é obrigatória' })
    .regex(/^postgres(ql)?:\/\//, 'DATABASE_URL deve ser uma URL do PostgreSQL'),
  POKEAPI_BASE_URL: z.url().default('https://pokeapi.co/api/v2'),

  JWT_ACCESS_SECRET: z
    .string({ error: 'JWT_ACCESS_SECRET é obrigatória' })
    .min(32, 'JWT_ACCESS_SECRET precisa ter pelo menos 32 caracteres'),
  ACCESS_TOKEN_TTL_SECONDS: z.coerce.number().int().positive().default(900),
  REFRESH_TOKEN_TTL_DAYS: z.coerce.number().int().positive().default(7),
  BCRYPT_ROUNDS: z.coerce.number().int().min(4).max(15).default(10),

  // lista separada por vírgula, ou * para liberar qualquer origem
  CORS_ORIGINS: z.string().default('*'),
  RATE_LIMIT_WINDOW_MS: z.coerce
    .number()
    .int()
    .positive()
    .default(15 * 60 * 1000),
  RATE_LIMIT_MAX: z.coerce.number().int().positive().default(100),
  AUTH_RATE_LIMIT_MAX: z.coerce.number().int().positive().default(10),
  // true quando roda atrás de proxy (Render, Fly...), para o rate limit pegar o IP certo
  TRUST_PROXY: z.stringbool().default(false),
});

function loadEnv() {
  const parsed = envSchema.safeParse(process.env);

  if (!parsed.success) {
    console.error('❌ Variáveis de ambiente inválidas:');
    for (const issue of parsed.error.issues) {
      console.error(`   - ${issue.path.join('.')}: ${issue.message}`);
    }
    console.error('Confira o seu .env (o .env.example tem todas as variáveis).');
    process.exit(1);
  }

  const data = parsed.data;
  return {
    nodeEnv: data.NODE_ENV,
    port: data.PORT,
    databaseUrl: data.DATABASE_URL,
    pokeApiBaseUrl: data.POKEAPI_BASE_URL,
    jwt: {
      accessSecret: data.JWT_ACCESS_SECRET,
      accessTokenTtl: data.ACCESS_TOKEN_TTL_SECONDS,
      refreshTokenTtlDays: data.REFRESH_TOKEN_TTL_DAYS,
    },
    bcryptRounds: data.BCRYPT_ROUNDS,
    corsOrigins:
      data.CORS_ORIGINS.trim() === '*'
        ? '*'
        : data.CORS_ORIGINS.split(',').map((origin) => origin.trim()),
    rateLimit: {
      windowMs: data.RATE_LIMIT_WINDOW_MS,
      max: data.RATE_LIMIT_MAX,
      authMax: data.AUTH_RATE_LIMIT_MAX,
    },
    trustProxy: data.TRUST_PROXY,
  };
}

export const env = loadEnv();
export type Env = typeof env;
