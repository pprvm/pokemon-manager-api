import { beforeEach, describe, expect, it } from 'vitest';
import { CapturePokemonUseCase } from '@application/use-cases/capture/CapturePokemonUseCase';
import { MAX_TEAM_SIZE } from '@domain/entities/Capture';
import { TeamFullError } from '@domain/errors/CaptureErrors';
import { PokemonNotFoundInPokedexError } from '@domain/errors/PokedexErrors';
import { TrainerNotFoundError } from '@domain/errors/TrainerErrors';
import { InMemoryCaptureRepository } from '@infra/database/in-memory/InMemoryCaptureRepository';
import { InMemoryTrainerRepository } from '@infra/database/in-memory/InMemoryTrainerRepository';
import { makeTrainerProps } from '@tests/support/factories';
import { FakePokeApiGateway } from '@tests/support/FakePokeApiGateway';

describe('CapturePokemonUseCase', () => {
  let trainers: InMemoryTrainerRepository;
  let captures: InMemoryCaptureRepository;
  let pokeApi: FakePokeApiGateway;
  let sut: CapturePokemonUseCase;
  let trainerId: string;

  beforeEach(async () => {
    trainers = new InMemoryTrainerRepository();
    captures = new InMemoryCaptureRepository();
    pokeApi = new FakePokeApiGateway();
    sut = new CapturePokemonUseCase(trainers, captures, pokeApi);
    trainerId = (await trainers.create(makeTrainerProps())).id;
  });

  it('captura com os dados oficiais da Pokédex', async () => {
    const capture = await sut.execute({ trainerId, pokemonName: 'Pikachu', nickname: ' Pika ' });

    expect(capture).toMatchObject({
      pokedexNumber: 25,
      name: 'pikachu',
      nickname: 'Pika',
      types: ['electric'],
      spriteUrl: 'https://sprites.test/25.png',
    });
    expect(capture.baseStats.total).toBe(300);
    expect(captures.items).toHaveLength(1);
  });

  it(`aceita até ${MAX_TEAM_SIZE} pokémons e barra o próximo`, async () => {
    for (let i = 0; i < MAX_TEAM_SIZE; i++) {
      await sut.execute({ trainerId, pokemonName: 'eevee' });
    }

    await expect(sut.execute({ trainerId, pokemonName: 'gengar' })).rejects.toBeInstanceOf(
      TeamFullError,
    );
    expect(await captures.countByTrainerId(trainerId)).toBe(MAX_TEAM_SIZE);
  });

  it('com o time cheio nem chega a consultar a PokéAPI', async () => {
    for (let i = 0; i < MAX_TEAM_SIZE; i++) {
      await sut.execute({ trainerId, pokemonName: 'eevee' });
    }
    pokeApi.calls = [];

    await expect(sut.execute({ trainerId, pokemonName: 'gengar' })).rejects.toThrow();
    expect(pokeApi.calls).toHaveLength(0);
  });

  it('o limite é por treinador', async () => {
    const otherId = (await trainers.create(makeTrainerProps({ email: 'gary@pallet.com' }))).id;
    for (let i = 0; i < MAX_TEAM_SIZE; i++) {
      await sut.execute({ trainerId, pokemonName: 'eevee' });
    }

    await expect(sut.execute({ trainerId: otherId, pokemonName: 'eevee' })).resolves.toBeDefined();
  });

  it('falha se o treinador não existe', async () => {
    await expect(
      sut.execute({ trainerId: crypto.randomUUID(), pokemonName: 'pikachu' }),
    ).rejects.toBeInstanceOf(TrainerNotFoundError);
  });

  it('falha se o pokémon não existe na Pokédex', async () => {
    await expect(sut.execute({ trainerId, pokemonName: 'agumon' })).rejects.toBeInstanceOf(
      PokemonNotFoundInPokedexError,
    );
    expect(captures.items).toHaveLength(0);
  });
});
