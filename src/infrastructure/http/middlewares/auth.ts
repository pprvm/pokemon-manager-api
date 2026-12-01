import type { NextFunction, Request, RequestHandler, Response } from 'express';
import type { ITokenService } from '@application/ports/ITokenService';
import { ForbiddenError, UnauthorizedError } from '@domain/errors/AuthErrors';
import type { Role } from '@domain/value-objects/Role';

export interface AuthMiddlewares {
  /** exige header Authorization: Bearer <token> válido */
  authenticate: RequestHandler;
  /** RBAC: só deixa passar quem tem um dos papéis informados (usar depois do authenticate) */
  authorize: (...roles: Role[]) => RequestHandler;
}

export function createAuthMiddlewares(tokenService: ITokenService): AuthMiddlewares {
  const authenticate = (req: Request, _res: Response, next: NextFunction) => {
    const header = req.headers.authorization;
    const [scheme, token] = header?.split(' ') ?? [];

    if (scheme !== 'Bearer' || !token) {
      throw new UnauthorizedError('Envie o header Authorization: Bearer <token>');
    }

    const payload = tokenService.verifyAccessToken(token);
    if (!payload) {
      throw new UnauthorizedError('Token inválido ou expirado');
    }

    req.auth = { trainerId: payload.sub, role: payload.role };
    next();
  };

  const authorize =
    (...roles: Role[]) =>
    (req: Request, _res: Response, next: NextFunction) => {
      if (!req.auth) {
        throw new UnauthorizedError();
      }
      if (!roles.includes(req.auth.role)) {
        throw new ForbiddenError(`Ação permitida apenas para: ${roles.join(', ')}`);
      }
      next();
    };

  return { authenticate, authorize };
}

/** Para controllers de rotas protegidas: garante que o auth existe. */
export function getAuth(req: Request): NonNullable<Request['auth']> {
  if (!req.auth) {
    throw new UnauthorizedError();
  }
  return req.auth;
}
