import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { env } from '@main/config/env';
import { createTestApp } from './helpers';

describe('Hardening HTTP (E2E)', () => {
  // limite baixo só neste arquivo, para testar o bloqueio de força bruta
  const { app, container } = createTestApp({ rateLimit: { ...env.rateLimit, authMax: 3 } });

  beforeAll(() => container.prisma.$connect());
  afterAll(() => container.prisma.$disconnect());

  it('envia headers de segurança do Helmet e esconde o Express', async () => {
    const res = await request(app).get('/health').expect(200);

    expect(res.headers['x-powered-by']).toBeUndefined();
    expect(res.headers['x-content-type-options']).toBe('nosniff');
    expect(res.headers['content-security-policy']).toBeDefined();
    expect(res.headers['strict-transport-security']).toBeDefined();
  });

  it('responde ao CORS', async () => {
    const res = await request(app).get('/api/v1/pokemons').set('Origin', 'http://localhost:5173');
    expect(res.headers['access-control-allow-origin']).toBe('*');
  });

  it('bloqueia muitas tentativas de login com 429', async () => {
    const attempt = () =>
      request(app)
        .post('/api/v1/auth/login')
        .send({ email: 'ninguem@pallet.com', password: 'qualquer123' });

    for (let i = 0; i < 3; i++) {
      await attempt().expect(401);
    }
    const blocked = await attempt().expect(429);
    expect(blocked.body.error).toBe('TOO_MANY_REQUESTS');
  });

  it('rota inexistente devolve 404 no formato padrão', async () => {
    const res = await request(app).get('/api/v1/nao-existe').expect(404);
    expect(res.body.error).toBe('ROUTE_NOT_FOUND');
  });
});
