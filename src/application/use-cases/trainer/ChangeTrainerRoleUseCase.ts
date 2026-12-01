import type { TrainerDTO } from '@application/dtos/TrainerDTO';
import { toTrainerDTO } from '@application/dtos/TrainerDTO';
import { ForbiddenError } from '@domain/errors/AuthErrors';
import { CannotChangeOwnRoleError, TrainerNotFoundError } from '@domain/errors/TrainerErrors';
import type { ITrainerRepository } from '@domain/repositories/ITrainerRepository';
import type { Role } from '@domain/value-objects/Role';

export interface ChangeTrainerRoleInput {
  actor: { id: string; role: Role };
  targetTrainerId: string;
  newRole: Role;
}

/**
 * A rota já garante que só GYM_LEADER e ADMIN chegam aqui. As regras extras:
 * - ninguém muda o próprio perfil;
 * - só ADMIN mexe em ADMIN (promover para ADMIN ou rebaixar um ADMIN).
 */
export class ChangeTrainerRoleUseCase {
  constructor(private readonly trainerRepository: ITrainerRepository) {}

  async execute({ actor, targetTrainerId, newRole }: ChangeTrainerRoleInput): Promise<TrainerDTO> {
    if (actor.id === targetTrainerId) {
      throw new CannotChangeOwnRoleError();
    }

    const target = await this.trainerRepository.findById(targetTrainerId);
    if (!target) {
      throw new TrainerNotFoundError(targetTrainerId);
    }

    const touchesAdmin = newRole === 'ADMIN' || target.role === 'ADMIN';
    if (touchesAdmin && actor.role !== 'ADMIN') {
      throw new ForbiddenError('Apenas ADMIN pode conceder ou remover o perfil ADMIN');
    }

    if (target.role === newRole) {
      return toTrainerDTO(target);
    }

    const updated = await this.trainerRepository.updateRole(targetTrainerId, newRole);
    return toTrainerDTO(updated);
  }
}
