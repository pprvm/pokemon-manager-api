import type { Role } from '@domain/value-objects/Role';

export interface Trainer {
  id: string;
  name: string;
  email: string;
  /** Hash bcrypt da senha. Nunca deve sair da API (ver TrainerDTO). */
  passwordHash: string;
  role: Role;
  createdAt: Date;
  updatedAt: Date;
}

export type TrainerProps = Pick<Trainer, 'name' | 'email' | 'passwordHash' | 'role'>;
