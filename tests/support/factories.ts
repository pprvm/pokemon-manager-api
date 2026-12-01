import type { PokemonProps } from '@domain/entities/Pokemon';
import type { TrainerProps } from '@domain/entities/Trainer';

export function makeTrainerProps(overrides: Partial<TrainerProps> = {}): TrainerProps {
  return {
    name: 'Ash Ketchum',
    email: 'ash@pallet.com',
    passwordHash: 'hashed:pikachu123',
    role: 'TRAINER',
    ...overrides,
  };
}

export function makePokemonProps(overrides: Partial<PokemonProps> = {}): PokemonProps {
  return {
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
    spriteUrl: null,
    ...overrides,
  };
}
