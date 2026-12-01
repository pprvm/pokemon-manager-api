import type { Express } from 'express';
import request from 'supertest';
import { env } from '@main/config/env';
import type { Env } from '@main/config/env';
import { createApp } from '@main/app';
import { buildContainer } from '@main/container';
import type { Container } from '@main/container';
import { BcryptPasswordHasher } from '@infra/providers/BcryptPasswordHasher';
import type { Role } from '@domain/value-objects/Role';
import { FakePokeApiGateway } from '@tests/support/FakePokeApiGateway';

export interface TestApp {
  app: Express;
  container: Container;
}

export function createTestApp(configOverrides: Partial<Env> = {}): TestApp {
  const container = buildContainer(
    { ...env, ...configOverrides },
    { pokeApi: new FakePokeApiGateway() },
  );
  return { app: createApp(container), container };
}

export async function resetDatabase(container: Container) {
  await container.prisma.$executeRawUnsafe(
    'TRUNCATE TABLE "refresh_tokens", "captures", "trainers", "pokemons" RESTART IDENTITY CASCADE',
  );
}

interface TrainerData {
  name: string;
  email: string;
  password: string;
}

export const ash: TrainerData = {
  name: 'Ash Ketchum',
  email: 'ash@pallet.com',
  password: 'pikachu123',
};
export const gary: TrainerData = {
  name: 'Gary Oak',
  email: 'gary@pallet.com',
  password: 'eevee1234',
};

/** registra pela API e já faz login; devolve token e id */
export async function registerAndLogin(app: Express, data: TrainerData) {
  await request(app).post('/api/v1/auth/register').send(data).expect(201);
  const res = await request(app)
    .post('/api/v1/auth/login')
    .send({ email: data.email, password: data.password })
    .expect(200);
  const body = res.body as { accessToken: string; refreshToken: string; trainer: { id: string } };
  return { token: body.accessToken, refreshToken: body.refreshToken, id: body.trainer.id };
}

/** cria direto no banco um treinador com papel elevado (ADMIN/GYM_LEADER) e faz login */
export async function createPrivilegedAndLogin(
  { app, container }: TestApp,
  role: Role,
  email = `${role.toLowerCase()}@pokemanager.dev`,
) {
  const password = 'senhaForte123';
  await container.prisma.trainer.create({
    data: {
      name: role,
      email,
      role,
      passwordHash: await new BcryptPasswordHasher(4).hash(password),
    },
  });
  const res = await request(app).post('/api/v1/auth/login').send({ email, password }).expect(200);
  const body = res.body as { accessToken: string; trainer: { id: string } };
  return { token: body.accessToken, id: body.trainer.id };
}
