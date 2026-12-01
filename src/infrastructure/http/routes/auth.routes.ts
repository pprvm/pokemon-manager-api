import type { RequestHandler } from 'express';
import { Router } from 'express';
import type { AuthController } from '../controllers/AuthController';

export function authRoutes(controller: AuthController, authLimiter: RequestHandler): Router {
  const router = Router();

  router.post('/register', authLimiter, controller.register);
  router.post('/login', authLimiter, controller.login);
  router.post('/refresh', authLimiter, controller.refresh);
  router.post('/logout', controller.logout);

  return router;
}
