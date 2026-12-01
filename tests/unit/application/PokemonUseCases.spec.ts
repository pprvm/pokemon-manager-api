import { beforeEach, describe, expect, it } from 'vitest';
import { CreatePokemonUseCase } from '@application/use-cases/pokemon/CreatePokemonUseCase';
import { DeletePokemonUseCase } from '@application/use-cases/pokemon/DeletePokemonUseCase';
import { ListPokemonsUseCase } from '@application/use-cases/pokemon/ListPokemonsUseCase';
import { UpdatePokemonUseCase } from '@application/use-cases/pokemon/UpdatePokemonUseCase';
import {
  InvalidPokemonDataError,
  PokemonAlreadyRegisteredError,
  PokemonNotFoundError,
} from '@domain/errors/PokemonErrors';
import { InMemoryPokemonRepository } from '@infra/database/in-memory/InMemoryPokemonRepository';
import { makePokemonProps } from '@tests/support/factories';

describe('Casos de uso do catálogo', () => {
  let repository: InMemoryPokemonRepository;

  beforeEach(() => {
    repository = new InMemoryPokemonRepository([
      makePokemonProps({ pokedexNumber: 4, name: 'charmander', types: ['fire'] }),
      makePokemonProps({ pokedexNumber: 1, name: 'bulbasaur', types: ['grass', 'poison'] }),
    ]);
  });

  it('lista ordenado pelo número da pokédex e filtra por tipo', async () => {
    const list = new ListPokemonsUseCase(repository);

    expect((await list.execute()).map((p) => p.name)).toEqual(['bulbasaur', 'charmander']);
    expect((await list.execute({ type: 'fire' })).map((p) => p.name)).toEqual(['charmander']);
  });

  it('cadastra normalizando o nome', async () => {
    const pokemon = await new CreatePokemonUseCase(repository).execute(
      makePokemonProps({ name: '  PikaChu ' }),
    );
    expect(pokemon.name).toBe('pikachu');
    expect(pokemon.id).toBeDefined();
  });

  it('não deixa cadastrar nome ou número repetido', async () => {
    const create = new CreatePokemonUseCase(repository);

    await expect(
      create.execute(makePokemonProps({ name: 'charmander', pokedexNumber: 999 })),
    ).rejects.toBeInstanceOf(PokemonAlreadyRegisteredError);
    await expect(
      create.execute(makePokemonProps({ name: 'outro', pokedexNumber: 4 })),
    ).rejects.toBeInstanceOf(PokemonAlreadyRegisteredError);
  });

  it('atualiza só os atributos enviados', async () => {
    const updated = await new UpdatePokemonUseCase(repository).execute(1, {
      baseStats: { speed: 100 },
    });

    expect(updated.baseStats.speed).toBe(100);
    expect(updated.baseStats.hp).toBe(35);
  });

  it('valida o estado final na atualização', async () => {
    await expect(
      new UpdatePokemonUseCase(repository).execute(1, { types: ['fire', 'water', 'grass'] }),
    ).rejects.toBeInstanceOf(InvalidPokemonDataError);
  });

  it('remove e depois não encontra mais', async () => {
    const remove = new DeletePokemonUseCase(repository);
    await remove.execute(1);
    await expect(remove.execute(1)).rejects.toBeInstanceOf(PokemonNotFoundError);
  });
});
