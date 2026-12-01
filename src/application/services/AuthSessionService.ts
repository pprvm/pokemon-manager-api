import type { AuthSessionDTO } from '@application/dtos/AuthSessionDTO';
import { toTrainerDTO } from '@application/dtos/TrainerDTO';
import type { ITokenService } from '@application/ports/ITokenService';
import type { Trainer } from '@domain/entities/Trainer';
import type { IRefreshTokenRepository } from '@domain/repositories/IRefreshTokenRepository';

const DAY_IN_MS = 24 * 60 * 60 * 1000;

/** Emite o par access + refresh token. Usado pelo login e pelo refresh. */
export class AuthSessionService {
  constructor(
    private readonly tokenService: ITokenService,
    private readonly refreshTokenRepository: IRefreshTokenRepository,
    private readonly refreshTokenTtlDays: number,
  ) {}

  async issue(trainer: Trainer): Promise<AuthSessionDTO> {
    const accessToken = this.tokenService.signAccessToken({ sub: trainer.id, role: trainer.role });

    const refreshToken = this.tokenService.generateRefreshToken();
    await this.refreshTokenRepository.create({
      trainerId: trainer.id,
      tokenHash: this.tokenService.hashRefreshToken(refreshToken),
      expiresAt: new Date(Date.now() + this.refreshTokenTtlDays * DAY_IN_MS),
    });

    return {
      tokenType: 'Bearer',
      accessToken,
      expiresIn: this.tokenService.accessTokenTtl,
      refreshToken,
      trainer: toTrainerDTO(trainer),
    };
  }
}
