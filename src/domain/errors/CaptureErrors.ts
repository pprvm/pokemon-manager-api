import { MAX_TEAM_SIZE } from '@domain/entities/Capture';
import { AppError } from '@shared/errors/AppError';

export class TeamFullError extends AppError {
  constructor() {
    super(
      `O time já está completo: um treinador pode ter no máximo ${MAX_TEAM_SIZE} pokémons`,
      422,
      'TEAM_FULL',
    );
  }
}

export class CaptureNotFoundError extends AppError {
  constructor(id: string) {
    super(`Captura "${id}" não encontrada`, 404, 'CAPTURE_NOT_FOUND');
  }
}

export class NotCaptureOwnerError extends AppError {
  constructor() {
    super('Só o treinador dono do pokémon pode soltá-lo', 403, 'NOT_CAPTURE_OWNER');
  }
}
