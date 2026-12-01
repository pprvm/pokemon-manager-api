import type { PokedexEntry } from '@domain/entities/PokedexEntry';
import type { IPokeApiGateway } from '@domain/gateways/IPokeApiGateway';
import type { PokemonType } from '@domain/value-objects/PokemonType';

function entry(pokedexNumber: number, name: string, types: PokemonType[]): PokedexEntry {
  return {
    pokedexNumber,
    name,
    types,
    height: 10,
    weight: 100,
    baseStats: {
      hp: 50,
      attack: 50,
      defense: 50,
      specialAttack: 50,
      specialDefense: 50,
      speed: 50,
    },
    abilities: ['ability'],
    spriteUrl: `https://sprites.test/${pokedexNumber}.png`,
  };
}

/** PokéAPI de mentira: testes não dependem de rede nem da API real estar no ar. */
export class FakePokeApiGateway implements IPokeApiGateway {
  public calls: string[] = [];

  private readonly pokedex = new Map<string, PokedexEntry>(
    [
      entry(1, 'bulbasaur', ['grass', 'poison']),
      entry(4, 'charmander', ['fire']),
      entry(6, 'charizard', ['fire', 'flying']),
      entry(7, 'squirtle', ['water']),
      entry(25, 'pikachu', ['electric']),
      entry(94, 'gengar', ['ghost', 'poison']),
      entry(133, 'eevee', ['normal']),
    ].map((e) => [e.name, e]),
  );

  findByName(name: string): Promise<PokedexEntry | null> {
    this.calls.push(name);
    return Promise.resolve(this.pokedex.get(name) ?? null);
  }
}
