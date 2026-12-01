import { beforeEach, describe, expect, it } from 'vitest';
import { ChangeTrainerRoleUseCase } from '@application/use-cases/trainer/ChangeTrainerRoleUseCase';
import { ForbiddenError } from '@domain/errors/AuthErrors';
import { CannotChangeOwnRoleError, TrainerNotFoundError } from '@domain/errors/TrainerErrors';
import type { Role } from '@domain/value-objects/Role';
import { InMemoryTrainerRepository } from '@infra/database/in-memory/InMemoryTrainerRepository';
import { makeTrainerProps } from '@tests/support/factories';

describe('ChangeTrainerRoleUseCase', () => {
  let trainers: InMemoryTrainerRepository;
  let sut: ChangeTrainerRoleUseCase;
  const ids: Record<'admin' | 'leader' | 'trainer', string> = {
    admin: '',
    leader: '',
    trainer: '',
  };

  const actor = (key: keyof typeof ids, role: Role) => ({ id: ids[key], role });

  beforeEach(async () => {
    trainers = new InMemoryTrainerRepository();
    sut = new ChangeTrainerRoleUseCase(trainers);
    ids.admin = (await trainers.create(makeTrainerProps({ email: 'a@x.com', role: 'ADMIN' }))).id;
    ids.leader = (
      await trainers.create(makeTrainerProps({ email: 'l@x.com', role: 'GYM_LEADER' }))
    ).id;
    ids.trainer = (
      await trainers.create(makeTrainerProps({ email: 't@x.com', role: 'TRAINER' }))
    ).id;
  });

  it('GYM_LEADER promove TRAINER a GYM_LEADER', async () => {
    const result = await sut.execute({
      actor: actor('leader', 'GYM_LEADER'),
      targetTrainerId: ids.trainer,
      newRole: 'GYM_LEADER',
    });
    expect(result.role).toBe('GYM_LEADER');
    expect(result).not.toHaveProperty('passwordHash');
  });

  it('só ADMIN concede ADMIN', async () => {
    await expect(
      sut.execute({
        actor: actor('leader', 'GYM_LEADER'),
        targetTrainerId: ids.trainer,
        newRole: 'ADMIN',
      }),
    ).rejects.toBeInstanceOf(ForbiddenError);

    const result = await sut.execute({
      actor: actor('admin', 'ADMIN'),
      targetTrainerId: ids.trainer,
      newRole: 'ADMIN',
    });
    expect(result.role).toBe('ADMIN');
  });

  it('GYM_LEADER não rebaixa ADMIN', async () => {
    await expect(
      sut.execute({
        actor: actor('leader', 'GYM_LEADER'),
        targetTrainerId: ids.admin,
        newRole: 'TRAINER',
      }),
    ).rejects.toBeInstanceOf(ForbiddenError);
  });

  it('ninguém altera o próprio papel', async () => {
    await expect(
      sut.execute({
        actor: actor('admin', 'ADMIN'),
        targetTrainerId: ids.admin,
        newRole: 'TRAINER',
      }),
    ).rejects.toBeInstanceOf(CannotChangeOwnRoleError);
  });

  it('treinador inexistente', async () => {
    await expect(
      sut.execute({
        actor: actor('admin', 'ADMIN'),
        targetTrainerId: crypto.randomUUID(),
        newRole: 'TRAINER',
      }),
    ).rejects.toBeInstanceOf(TrainerNotFoundError);
  });
});
