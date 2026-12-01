import type { Trainer } from '@domain/entities/Trainer';
import type { Role } from '@domain/value-objects/Role';

/** Formato público do treinador: tudo menos o hash da senha. */
export interface TrainerDTO {
  id: string;
  name: string;
  email: string;
  role: Role;
  createdAt: Date;
  updatedAt: Date;
}

// lista explícita de campos (em vez de remover o passwordHash com spread):
// se alguém adicionar um campo sensível na entidade, ele não vaza por acidente
export function toTrainerDTO(trainer: Trainer): TrainerDTO {
  return {
    id: trainer.id,
    name: trainer.name,
    email: trainer.email,
    role: trainer.role,
    createdAt: trainer.createdAt,
    updatedAt: trainer.updatedAt,
  };
}
