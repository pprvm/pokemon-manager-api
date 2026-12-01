import { Router } from 'express';
import type { TrainerController } from '../controllers/TrainerController';
import type { AuthMiddlewares } from '../middlewares/auth';

export function trainerRoutes(
  controller: TrainerController,
  { authenticate, authorize }: AuthMiddlewares,
): Router {
  const router = Router();

  // cadastro público agora é pelo /auth/register; aqui só ADMIN (pode definir o papel)
  router.post('/', authenticate, authorize('ADMIN'), controller.create);
  router.post('/:trainerId/captures', authenticate, controller.capture);
  router.get('/:trainerId/team', controller.getTeam);
  router.patch('/:id/role', authenticate, authorize('GYM_LEADER', 'ADMIN'), controller.changeRole);

  return router;
}
