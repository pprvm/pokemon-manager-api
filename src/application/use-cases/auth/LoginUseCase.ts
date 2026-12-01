import type { AuthSessionDTO } from '@application/dtos/AuthSessionDTO';
import type { IPasswordHasher } from '@application/ports/IPasswordHasher';
import type { AuthSessionService } from '@application/services/AuthSessionService';
import { InvalidCredentialsError } from '@domain/errors/AuthErrors';
import type { ITrainerRepository } from '@domain/repositories/ITrainerRepository';

export interface LoginInput {
  email: string;
  password: string;
}

// Hash bcrypt válido de uma senha qualquer. Quando o e-mail não existe, a gente
// compara com ele mesmo assim, para a resposta demorar o mesmo tempo e não dar
// pra descobrir quais e-mails estão cadastrados medindo o tempo da requisição.
const DUMMY_HASH = '$2b$10$INLs1wumNGHqY4ySvq.evumxRVDCFCy07A5xhAWKflFJM6LVLnOJG';

export class LoginUseCase {
  constructor(
    private readonly trainerRepository: ITrainerRepository,
    private readonly passwordHasher: IPasswordHasher,
    private readonly sessionService: AuthSessionService,
  ) {}

  async execute(input: LoginInput): Promise<AuthSessionDTO> {
    const trainer = await this.trainerRepository.findByEmail(input.email.trim().toLowerCase());

    const passwordMatches = await this.passwordHasher.compare(
      input.password,
      trainer?.passwordHash || DUMMY_HASH,
    );

    // treinadores criados na entrega 2 ficaram sem senha (passwordHash vazio)
    if (!trainer || !trainer.passwordHash || !passwordMatches) {
      throw new InvalidCredentialsError();
    }

    return this.sessionService.issue(trainer);
  }
}
