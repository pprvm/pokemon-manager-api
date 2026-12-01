import type { RequestHandler } from 'express';
import { Router } from 'express';
import type { AuthController } from '../controllers/AuthController';
import type { MeController } from '../controllers/MeController';
import type { PokedexController } from '../controllers/PokedexController';
import type { PokemonController } from '../controllers/PokemonController';
import type { TrainerController } from '../controllers/TrainerController';
import type { AuthMiddlewares } from '../middlewares/auth';
import { authRoutes } from './auth.routes';
import { meRoutes } from './me.routes';
import { pokedexRoutes } from './pokedex.routes';
import { pokemonRoutes } from './pokemon.routes';
import { trainerRoutes } from './trainer.routes';

interface V1Dependencies {
  authController: AuthController;
  meController: MeController;
  pokemonController: PokemonController;
  pokedexController: PokedexController;
  trainerController: TrainerController;
  authMiddlewares: AuthMiddlewares;
  authLimiter: RequestHandler;
}

export function v1Routes(deps: V1Dependencies): Router {
  const router = Router();

  router.use('/auth', authRoutes(deps.authController, deps.authLimiter));
  router.use('/me', meRoutes(deps.meController, deps.authMiddlewares));
  router.use('/pokemons', pokemonRoutes(deps.pokemonController, deps.authMiddlewares));
  router.use('/pokedex', pokedexRoutes(deps.pokedexController));
  router.use('/trainers', trainerRoutes(deps.trainerController, deps.authMiddlewares));

  return router;
}
