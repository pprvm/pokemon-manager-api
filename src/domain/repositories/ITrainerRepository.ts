import type { Trainer, TrainerProps } from '@domain/entities/Trainer';
import type { Role } from '@domain/value-objects/Role';

export interface ITrainerRepository {
  create(data: TrainerProps): Promise<Trainer>;
  findById(id: string): Promise<Trainer | null>;
  findByEmail(email: string): Promise<Trainer | null>;
  updateRole(id: string, role: Role): Promise<Trainer>;
}
