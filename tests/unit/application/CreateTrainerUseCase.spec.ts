import { beforeEach, describe, expect, it } from 'vitest';
import { CreateTrainerUseCase } from '@application/use-cases/trainer/CreateTrainerUseCase';
import { EmailAlreadyInUseError } from '@domain/errors/TrainerErrors';
import { InMemoryTrainerRepository } from '@infra/database/in-memory/InMemoryTrainerRepository';
import { FakePasswordHasher } from '@tests/support/FakePasswordHasher';

describe('CreateTrainerUseCase', () => {
  let trainers: InMemoryTrainerRepository;
  let sut: CreateTrainerUseCase;

  beforeEach(() => {
    trainers = new InMemoryTrainerRepository();
    sut = new CreateTrainerUseCase(trainers, new FakePasswordHasher());
  });

  it('salva a senha com hash e nunca devolve o hash', async () => {
    const result = await sut.execute({
      name: ' Ash ',
      email: 'ASH@Pallet.com',
      password: 'pikachu123',
    });

    expect(result).not.toHaveProperty('passwordHash');
    expect(result).toMatchObject({ name: 'Ash', email: 'ash@pallet.com', role: 'TRAINER' });
    expect(trainers.items[0]?.passwordHash).toBe('hashed:pikachu123');
  });

  it('respeita o papel quando informado', async () => {
    const result = await sut.execute({
      name: 'Brock',
      email: 'brock@pewter.com',
      password: 'onix12345',
      role: 'GYM_LEADER',
    });
    expect(result.role).toBe('GYM_LEADER');
  });

  it('não aceita e-mail repetido, mesmo com maiúsculas', async () => {
    await sut.execute({ name: 'Ash', email: 'ash@pallet.com', password: 'pikachu123' });

    await expect(
      sut.execute({ name: 'Outro', email: 'Ash@PALLET.com', password: 'pikachu123' }),
    ).rejects.toBeInstanceOf(EmailAlreadyInUseError);
  });
});
