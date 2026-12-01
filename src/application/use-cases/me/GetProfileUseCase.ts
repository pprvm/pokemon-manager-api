import type { TrainerDTO } from '@application/dtos/TrainerDTO';
import { toTrainerDTO } from '@application/dtos/TrainerDTO';
import { TrainerNotFoundError } from '@domain/errors/TrainerErrors';
import type { ITrainerRepository } from '@domain/repositories/ITrainerRepository';

export class GetProfileUseCase {
  constructor(private readonly trainerRepository: ITrainerRepository) {}

  async execute(trainerId: string): Promise<TrainerDTO> {
    const trainer = await this.trainerRepository.findById(trainerId);
    if (!trainer) {
      throw new TrainerNotFoundError(trainerId);
    }
    return toTrainerDTO(trainer);
  }
}
