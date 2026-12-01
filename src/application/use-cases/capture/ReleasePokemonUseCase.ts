import { CaptureNotFoundError, NotCaptureOwnerError } from '@domain/errors/CaptureErrors';
import type { ICaptureRepository } from '@domain/repositories/ICaptureRepository';

export interface ReleasePokemonInput {
  trainerId: string;
  captureId: string;
}

export class ReleasePokemonUseCase {
  constructor(private readonly captureRepository: ICaptureRepository) {}

  async execute({ trainerId, captureId }: ReleasePokemonInput): Promise<void> {
    const capture = await this.captureRepository.findById(captureId);
    if (!capture) {
      throw new CaptureNotFoundError(captureId);
    }
    if (capture.trainerId !== trainerId) {
      throw new NotCaptureOwnerError();
    }
    await this.captureRepository.delete(captureId);
  }
}
