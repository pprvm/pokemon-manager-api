import { beforeEach, describe, expect, it } from 'vitest';
import { ReleasePokemonUseCase } from '@application/use-cases/capture/ReleasePokemonUseCase';
import { CaptureNotFoundError, NotCaptureOwnerError } from '@domain/errors/CaptureErrors';
import { InMemoryCaptureRepository } from '@infra/database/in-memory/InMemoryCaptureRepository';

describe('ReleasePokemonUseCase', () => {
  let captures: InMemoryCaptureRepository;
  let sut: ReleasePokemonUseCase;
  let captureId: string;
  const ownerId = crypto.randomUUID();

  beforeEach(async () => {
    captures = new InMemoryCaptureRepository();
    sut = new ReleasePokemonUseCase(captures);
    const capture = await captures.create({
      trainerId: ownerId,
      pokedexNumber: 25,
      pokemonName: 'pikachu',
      nickname: null,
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
      spriteUrl: null,
    });
    captureId = capture.id;
  });

  it('o dono consegue soltar o pokémon', async () => {
    await sut.execute({ trainerId: ownerId, captureId });
    expect(captures.items).toHaveLength(0);
  });

  it('outro treinador não consegue', async () => {
    await expect(sut.execute({ trainerId: crypto.randomUUID(), captureId })).rejects.toBeInstanceOf(
      NotCaptureOwnerError,
    );
    expect(captures.items).toHaveLength(1);
  });

  it('captura inexistente gera 404', async () => {
    await expect(
      sut.execute({ trainerId: ownerId, captureId: crypto.randomUUID() }),
    ).rejects.toBeInstanceOf(CaptureNotFoundError);
  });
});
