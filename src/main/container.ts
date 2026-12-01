import { AuthSessionService } from '@application/services/AuthSessionService';
import { LoginUseCase } from '@application/use-cases/auth/LoginUseCase';
import { LogoutUseCase } from '@application/use-cases/auth/LogoutUseCase';
import { RefreshSessionUseCase } from '@application/use-cases/auth/RefreshSessionUseCase';
import { CapturePokemonUseCase } from '@application/use-cases/capture/CapturePokemonUseCase';
import { ReleasePokemonUseCase } from '@application/use-cases/capture/ReleasePokemonUseCase';
import { GetProfileUseCase } from '@application/use-cases/me/GetProfileUseCase';
import { SearchPokedexUseCase } from '@application/use-cases/pokedex/SearchPokedexUseCase';
import { CreatePokemonUseCase } from '@application/use-cases/pokemon/CreatePokemonUseCase';
import { DeletePokemonUseCase } from '@application/use-cases/pokemon/DeletePokemonUseCase';
import { GetPokemonByIdUseCase } from '@application/use-cases/pokemon/GetPokemonByIdUseCase';
import { ListPokemonsUseCase } from '@application/use-cases/pokemon/ListPokemonsUseCase';
import { UpdatePokemonUseCase } from '@application/use-cases/pokemon/UpdatePokemonUseCase';
import { ChangeTrainerRoleUseCase } from '@application/use-cases/trainer/ChangeTrainerRoleUseCase';
import { CreateTrainerUseCase } from '@application/use-cases/trainer/CreateTrainerUseCase';
import { GetTrainerTeamUseCase } from '@application/use-cases/trainer/GetTrainerTeamUseCase';
import { createPrismaClient } from '@infra/database/prisma/client';
import { PrismaCaptureRepository } from '@infra/database/prisma/repositories/PrismaCaptureRepository';
import { PrismaPokemonRepository } from '@infra/database/prisma/repositories/PrismaPokemonRepository';
import { PrismaRefreshTokenRepository } from '@infra/database/prisma/repositories/PrismaRefreshTokenRepository';
import { PrismaTrainerRepository } from '@infra/database/prisma/repositories/PrismaTrainerRepository';
import { AuthController } from '@infra/http/controllers/AuthController';
import { MeController } from '@infra/http/controllers/MeController';
import { PokedexController } from '@infra/http/controllers/PokedexController';
import { PokemonController } from '@infra/http/controllers/PokemonController';
import { TrainerController } from '@infra/http/controllers/TrainerController';
import { createAuthMiddlewares } from '@infra/http/middlewares/auth';
import { createRateLimiters } from '@infra/http/middlewares/rateLimit';
import { BcryptPasswordHasher } from '@infra/providers/BcryptPasswordHasher';
import { JwtTokenService } from '@infra/providers/JwtTokenService';
import { PokeApiGateway } from '@infra/providers/PokeApiGateway';
import type { IPokeApiGateway } from '@domain/gateways/IPokeApiGateway';
import type { Env } from './config/env';

/** Permite trocar dependências externas nos testes E2E (ex: PokéAPI falsa). */
export interface ContainerOverrides {
  pokeApi?: IPokeApiGateway;
}

/**
 * Composition root: único lugar que conhece as implementações concretas.
 * Na entrega 1 o catálogo usava o InMemoryPokemonRepository; trocar para o
 * Prisma foi só mudar a linha do repositório, sem mexer em domínio ou casos de uso.
 */
export function buildContainer(config: Env, overrides: ContainerOverrides = {}) {
  const prisma = createPrismaClient(config.databaseUrl);

  const pokemonRepository = new PrismaPokemonRepository(prisma);
  const trainerRepository = new PrismaTrainerRepository(prisma);
  const captureRepository = new PrismaCaptureRepository(prisma);
  const refreshTokenRepository = new PrismaRefreshTokenRepository(prisma);
  const pokeApi = overrides.pokeApi ?? new PokeApiGateway(config.pokeApiBaseUrl);

  const passwordHasher = new BcryptPasswordHasher(config.bcryptRounds);
  const tokenService = new JwtTokenService(config.jwt.accessSecret, config.jwt.accessTokenTtl);
  const sessionService = new AuthSessionService(
    tokenService,
    refreshTokenRepository,
    config.jwt.refreshTokenTtlDays,
  );

  const createTrainer = new CreateTrainerUseCase(trainerRepository, passwordHasher);
  const capturePokemon = new CapturePokemonUseCase(trainerRepository, captureRepository, pokeApi);
  const getTrainerTeam = new GetTrainerTeamUseCase(trainerRepository, captureRepository);

  const authController = new AuthController({
    createTrainer,
    login: new LoginUseCase(trainerRepository, passwordHasher, sessionService),
    refresh: new RefreshSessionUseCase(
      refreshTokenRepository,
      trainerRepository,
      tokenService,
      sessionService,
    ),
    logout: new LogoutUseCase(refreshTokenRepository, tokenService),
  });

  const meController = new MeController({
    profile: new GetProfileUseCase(trainerRepository),
    team: getTrainerTeam,
    capture: capturePokemon,
    release: new ReleasePokemonUseCase(captureRepository),
  });

  const pokemonController = new PokemonController({
    list: new ListPokemonsUseCase(pokemonRepository),
    getById: new GetPokemonByIdUseCase(pokemonRepository),
    create: new CreatePokemonUseCase(pokemonRepository),
    update: new UpdatePokemonUseCase(pokemonRepository),
    remove: new DeletePokemonUseCase(pokemonRepository),
  });

  const pokedexController = new PokedexController(new SearchPokedexUseCase(pokeApi));

  const trainerController = new TrainerController({
    create: createTrainer,
    capture: capturePokemon,
    getTeam: getTrainerTeam,
    changeRole: new ChangeTrainerRoleUseCase(trainerRepository),
  });

  const rateLimiters = createRateLimiters(config.rateLimit);

  return {
    config,
    prisma,
    authMiddlewares: createAuthMiddlewares(tokenService),
    rateLimiters,
    authController,
    meController,
    pokemonController,
    pokedexController,
    trainerController,
  };
}

export type Container = ReturnType<typeof buildContainer>;
