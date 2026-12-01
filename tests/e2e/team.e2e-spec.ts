import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { ash, createTestApp, gary, registerAndLogin, resetDatabase } from './helpers';

describe('Time do treinador (E2E)', () => {
  const { app, container } = createTestApp();
  let token: string;
  let trainerId: string;

  const catchPokemon = (pokemonName: string, auth = token) =>
    request(app)
      .post('/api/v1/me/team/catch')
      .set('Authorization', `Bearer ${auth}`)
      .send({ pokemonName });

  beforeAll(() => container.prisma.$connect());
  beforeEach(async () => {
    await resetDatabase(container);
    ({ token, id: trainerId } = await registerAndLogin(app, ash));
  });
  afterAll(() => container.prisma.$disconnect());

  it('captura usando o treinador do token', async () => {
    const res = await catchPokemon('pikachu').expect(201);

    expect(res.body).toMatchObject({ name: 'pikachu', types: ['electric'], pokedexNumber: 25 });
    const saved = await container.prisma.capture.findMany({ where: { trainerId } });
    expect(saved).toHaveLength(1);
  });

  it('captura exige login', async () => {
    await request(app).post('/api/v1/me/team/catch').send({ pokemonName: 'pikachu' }).expect(401);
  });

  it('lista o time (rota /me e rota pública)', async () => {
    await catchPokemon('pikachu');
    await catchPokemon('charizard');

    const mine = await request(app)
      .get('/api/v1/me/team')
      .set('Authorization', `Bearer ${token}`)
      .expect(200);
    expect(mine.body).toMatchObject({ size: 2, maxSize: 6 });
    expect(mine.body.pokemons.map((p: { name: string }) => p.name)).toEqual([
      'pikachu',
      'charizard',
    ]);

    const publicTeam = await request(app).get(`/api/v1/trainers/${trainerId}/team`).expect(200);
    expect(publicTeam.body.size).toBe(2);
  });

  it('barra o sétimo pokémon com 422', async () => {
    for (let i = 0; i < 6; i++) {
      await catchPokemon('eevee').expect(201);
    }
    const res = await catchPokemon('gengar').expect(422);
    expect(res.body.error).toBe('TEAM_FULL');
  });

  it('pokémon inexistente dá 404', async () => {
    await catchPokemon('agumon').expect(404);
  });

  it('só o dono solta o pokémon', async () => {
    const { body: capture } = await catchPokemon('pikachu');
    const other = await registerAndLogin(app, gary);

    await request(app)
      .delete(`/api/v1/me/team/${capture.id}`)
      .set('Authorization', `Bearer ${other.token}`)
      .expect(403);

    await request(app)
      .delete(`/api/v1/me/team/${capture.id}`)
      .set('Authorization', `Bearer ${token}`)
      .expect(204);

    expect(await container.prisma.capture.count()).toBe(0);
  });

  it('não captura para outro treinador pela rota /trainers/:id/captures', async () => {
    const other = await registerAndLogin(app, gary);
    await request(app)
      .post(`/api/v1/trainers/${trainerId}/captures`)
      .set('Authorization', `Bearer ${other.token}`)
      .send({ pokemonName: 'pikachu' })
      .expect(403);
  });
});
