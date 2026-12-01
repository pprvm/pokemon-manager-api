import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import {
  ash,
  createPrivilegedAndLogin,
  createTestApp,
  registerAndLogin,
  resetDatabase,
} from './helpers';

describe('Papéis de acesso / RBAC (E2E)', () => {
  const testApp = createTestApp();
  const { app, container } = testApp;

  beforeAll(() => container.prisma.$connect());
  beforeEach(() => resetDatabase(container));
  afterAll(() => container.prisma.$disconnect());

  const changeRole = (id: string, role: string, token: string) =>
    request(app)
      .patch(`/api/v1/trainers/${id}/role`)
      .set('Authorization', `Bearer ${token}`)
      .send({ role });

  it('TRAINER não pode alterar papéis', async () => {
    const trainer = await registerAndLogin(app, ash);
    await changeRole(trainer.id, 'GYM_LEADER', trainer.token).expect(403);
  });

  it('ADMIN promove um treinador e o novo papel vale após o refresh', async () => {
    const admin = await createPrivilegedAndLogin(testApp, 'ADMIN');
    const trainer = await registerAndLogin(app, ash);

    const res = await changeRole(trainer.id, 'GYM_LEADER', admin.token).expect(200);
    expect(res.body.role).toBe('GYM_LEADER');

    const refreshed = await request(app)
      .post('/api/v1/auth/refresh')
      .send({ refreshToken: trainer.refreshToken })
      .expect(200);
    expect(refreshed.body.trainer.role).toBe('GYM_LEADER');
  });

  it('GYM_LEADER não concede ADMIN', async () => {
    const leader = await createPrivilegedAndLogin(testApp, 'GYM_LEADER');
    const trainer = await registerAndLogin(app, ash);
    await changeRole(trainer.id, 'ADMIN', leader.token).expect(403);
  });

  it('escrita no catálogo exige GYM_LEADER ou ADMIN; leitura é pública', async () => {
    const trainer = await registerAndLogin(app, ash);
    const leader = await createPrivilegedAndLogin(testApp, 'GYM_LEADER');
    const pokemon = {
      pokedexNumber: 25,
      name: 'pikachu',
      types: ['electric'],
      height: 4,
      weight: 60,
      baseStats: {
        hp: 35,
        attack: 55,
        defense: 40,
        specialAttack: 50,
        specialDefense: 50,
        speed: 90,
      },
    };

    await request(app).post('/api/v1/pokemons').send(pokemon).expect(401);
    await request(app)
      .post('/api/v1/pokemons')
      .set('Authorization', `Bearer ${trainer.token}`)
      .send(pokemon)
      .expect(403);
    await request(app)
      .post('/api/v1/pokemons')
      .set('Authorization', `Bearer ${leader.token}`)
      .send(pokemon)
      .expect(201);

    const list = await request(app).get('/api/v1/pokemons').expect(200);
    expect(list.body).toHaveLength(1);
  });
});
