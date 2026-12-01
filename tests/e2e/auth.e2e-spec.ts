import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { ash, createTestApp, registerAndLogin, resetDatabase } from './helpers';

describe('Autenticação (E2E)', () => {
  const { app, container } = createTestApp();

  beforeAll(() => container.prisma.$connect());
  beforeEach(() => resetDatabase(container));
  afterAll(() => container.prisma.$disconnect());

  describe('POST /auth/register', () => {
    it('cadastra e não devolve a senha nem o hash', async () => {
      const res = await request(app).post('/api/v1/auth/register').send(ash).expect(201);

      expect(res.body).toMatchObject({ name: ash.name, email: ash.email, role: 'TRAINER' });
      expect(JSON.stringify(res.body)).not.toMatch(/password|hash/i);

      const saved = await container.prisma.trainer.findUnique({ where: { email: ash.email } });
      expect(saved?.passwordHash).toMatch(/^\$2[aby]\$/); // formato bcrypt
    });

    it('não deixa o usuário escolher o próprio papel', async () => {
      await request(app)
        .post('/api/v1/auth/register')
        .send({ ...ash, role: 'ADMIN' })
        .expect(400);
    });

    it('valida senha fraca e e-mail repetido', async () => {
      await request(app)
        .post('/api/v1/auth/register')
        .send({ ...ash, password: 'fraca' })
        .expect(400);
      await request(app).post('/api/v1/auth/register').send(ash).expect(201);
      await request(app).post('/api/v1/auth/register').send(ash).expect(409);
    });
  });

  describe('POST /auth/login', () => {
    it('devolve access token e refresh token', async () => {
      await request(app).post('/api/v1/auth/register').send(ash);
      const res = await request(app)
        .post('/api/v1/auth/login')
        .send({ email: ash.email, password: ash.password })
        .expect(200);

      expect(res.body).toMatchObject({ tokenType: 'Bearer', expiresIn: 900 });
      expect(res.body).toHaveProperty('accessToken');
      expect(res.body).toHaveProperty('refreshToken');
      expect(JSON.stringify(res.body)).not.toMatch(/hash/i);
    });

    it('senha errada dá 401', async () => {
      await request(app).post('/api/v1/auth/register').send(ash);
      const res = await request(app)
        .post('/api/v1/auth/login')
        .send({ email: ash.email, password: 'errada123' })
        .expect(401);
      expect(res.body.error).toBe('INVALID_CREDENTIALS');
    });
  });

  describe('GET /me', () => {
    it('exige token', async () => {
      await request(app).get('/api/v1/me').expect(401);
      await request(app)
        .get('/api/v1/me')
        .set('Authorization', 'Bearer token.falso.aqui')
        .expect(401);
    });

    it('devolve o treinador do token', async () => {
      const { token } = await registerAndLogin(app, ash);
      const res = await request(app).get('/api/v1/me').set('Authorization', `Bearer ${token}`);
      expect(res.status).toBe(200);
      expect(res.body.email).toBe(ash.email);
    });
  });

  describe('refresh e logout', () => {
    it('rotaciona o refresh token', async () => {
      const { refreshToken } = await registerAndLogin(app, ash);

      const res = await request(app)
        .post('/api/v1/auth/refresh')
        .send({ refreshToken })
        .expect(200);
      expect(res.body.refreshToken).not.toBe(refreshToken);

      // o antigo não vale mais
      await request(app).post('/api/v1/auth/refresh').send({ refreshToken }).expect(401);
    });

    it('logout invalida o refresh token', async () => {
      const { refreshToken } = await registerAndLogin(app, ash);
      await request(app).post('/api/v1/auth/logout').send({ refreshToken }).expect(204);
      await request(app).post('/api/v1/auth/refresh').send({ refreshToken }).expect(401);
    });
  });
});
