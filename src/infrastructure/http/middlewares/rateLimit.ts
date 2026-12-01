import { rateLimit } from 'express-rate-limit';

interface RateLimitConfig {
  windowMs: number;
  max: number;
  authMax: number;
}

const tooManyRequests = (message: string) => ({ error: 'TOO_MANY_REQUESTS', message });

export function createRateLimiters({ windowMs, max, authMax }: RateLimitConfig) {
  return {
    /** limite geral, por IP, para toda a API */
    global: rateLimit({
      windowMs,
      limit: max,
      standardHeaders: 'draft-8',
      legacyHeaders: false,
      message: tooManyRequests('Muitas requisições. Tente novamente em alguns minutos.'),
    }),
    /** limite bem menor para login/registro, contra força bruta de senha */
    auth: rateLimit({
      windowMs,
      limit: authMax,
      standardHeaders: 'draft-8',
      legacyHeaders: false,
      message: tooManyRequests(
        'Muitas tentativas de autenticação. Aguarde antes de tentar de novo.',
      ),
    }),
  };
}
