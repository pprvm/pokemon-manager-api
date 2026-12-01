import type { Role } from '@domain/value-objects/Role';

declare global {
  namespace Express {
    interface Request {
      /** preenchido pelo middleware de autenticação */
      auth?: {
        trainerId: string;
        role: Role;
      };
    }
  }
}

export {};
