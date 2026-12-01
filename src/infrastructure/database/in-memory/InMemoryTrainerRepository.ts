import { randomUUID } from 'node:crypto';
import type { Trainer, TrainerProps } from '@domain/entities/Trainer';
import { TrainerNotFoundError } from '@domain/errors/TrainerErrors';
import type { ITrainerRepository } from '@domain/repositories/ITrainerRepository';
import type { Role } from '@domain/value-objects/Role';

export class InMemoryTrainerRepository implements ITrainerRepository {
  public items: Trainer[] = [];

  create(data: TrainerProps): Promise<Trainer> {
    const now = new Date();
    const trainer: Trainer = { ...data, id: randomUUID(), createdAt: now, updatedAt: now };
    this.items.push(trainer);
    return Promise.resolve({ ...trainer });
  }

  findById(id: string): Promise<Trainer | null> {
    const found = this.items.find((t) => t.id === id);
    return Promise.resolve(found ? { ...found } : null);
  }

  findByEmail(email: string): Promise<Trainer | null> {
    const found = this.items.find((t) => t.email === email);
    return Promise.resolve(found ? { ...found } : null);
  }

  updateRole(id: string, role: Role): Promise<Trainer> {
    const trainer = this.items.find((t) => t.id === id);
    if (!trainer) {
      return Promise.reject(new TrainerNotFoundError(id));
    }
    trainer.role = role;
    trainer.updatedAt = new Date();
    return Promise.resolve({ ...trainer });
  }
}
