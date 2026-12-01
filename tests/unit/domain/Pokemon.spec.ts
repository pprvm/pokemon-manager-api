import { describe, expect, it } from 'vitest';
import { assertValidPokemon } from '@domain/entities/Pokemon';
import { InvalidPokemonDataError } from '@domain/errors/PokemonErrors';
import type { PokemonType } from '@domain/value-objects/PokemonType';
import { makePokemonProps } from '@tests/support/factories';

describe('assertValidPokemon', () => {
  it('aceita um pokémon válido', () => {
    expect(() => assertValidPokemon(makePokemonProps())).not.toThrow();
  });

  it('rejeita mais de dois tipos', () => {
    const props = makePokemonProps({ types: ['fire', 'water', 'grass'] });
    expect(() => assertValidPokemon(props)).toThrow(InvalidPokemonDataError);
  });

  it('rejeita tipo inexistente e tipos repetidos', () => {
    expect(() => assertValidPokemon(makePokemonProps({ types: ['laser' as PokemonType] }))).toThrow(
      InvalidPokemonDataError,
    );
    expect(() => assertValidPokemon(makePokemonProps({ types: ['fire', 'fire'] }))).toThrow(
      InvalidPokemonDataError,
    );
  });

  it('lista todos os problemas de uma vez', () => {
    const props = makePokemonProps({
      name: ' ',
      pokedexNumber: 0,
      baseStats: {
        hp: 0,
        attack: 300,
        defense: 40,
        specialAttack: 50,
        specialDefense: 50,
        speed: 90,
      },
    });

    try {
      assertValidPokemon(props);
      expect.unreachable();
    } catch (error) {
      expect(error).toBeInstanceOf(InvalidPokemonDataError);
      expect((error as InvalidPokemonDataError).details).toHaveLength(4);
    }
  });
});
