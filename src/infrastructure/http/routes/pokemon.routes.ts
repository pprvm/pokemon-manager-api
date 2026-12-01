import { Router } from 'express';
import type { PokemonController } from '../controllers/PokemonController';
import type { AuthMiddlewares } from '../middlewares/auth';

export function pokemonRoutes(
  controller: PokemonController,
  { authenticate, authorize }: AuthMiddlewares,
): Router {
  const router = Router();
  // alterar o catálogo é coisa de líder de ginásio ou admin; consultar é livre
  const canManageCatalog = [authenticate, authorize('GYM_LEADER', 'ADMIN')];

  router.get('/', controller.list);
  router.get('/:id', controller.getById);
  router.post('/', ...canManageCatalog, controller.create);
  router.put('/:id', ...canManageCatalog, controller.update);
  router.delete('/:id', ...canManageCatalog, controller.remove);

  return router;
}
