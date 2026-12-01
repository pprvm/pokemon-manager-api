import { Router } from 'express';
import type { MeController } from '../controllers/MeController';
import type { AuthMiddlewares } from '../middlewares/auth';

export function meRoutes(controller: MeController, { authenticate }: AuthMiddlewares): Router {
  const router = Router();

  // todas as rotas /me exigem login
  router.use(authenticate);

  router.get('/', controller.profile);
  router.get('/team', controller.team);
  router.post('/team/catch', controller.catch);
  router.delete('/team/:captureId', controller.release);

  return router;
}
