import type { TrainerDTO } from '@application/dtos/TrainerDTO';
import { toTrainerDTO } from '@application/dtos/TrainerDTO';
import type { IPasswordHasher } from '@application/ports/IPasswordHasher';
import { EmailAlreadyInUseError } from '@domain/errors/TrainerErrors';
import type { ITrainerRepository } from '@domain/repositories/ITrainerRepository';
import type { Role } from '@domain/value-objects/Role';

export interface CreateTrainerInput {
  name: string;
  email: string;
  password: string;
  role?: Role;
}

export class CreateTrainerUseCase {
  constructor(
    private readonly trainerRepository: ITrainerRepository,
    private readonly passwordHasher: IPasswordHasher,
  ) {}

  async execute(input: CreateTrainerInput): Promise<TrainerDTO> {
    const email = input.email.trim().toLowerCase();

    if (await this.trainerRepository.findByEmail(email)) {
      throw new EmailAlreadyInUseError(email);
    }

    const passwordHash = await this.passwordHasher.hash(input.password);
    const trainer = await this.trainerRepository.create({
      name: input.name.trim(),
      email,
      passwordHash,
      role: input.role ?? 'TRAINER',
    });

    return toTrainerDTO(trainer);
  }
}
