import type { AuthSessionDTO } from '@application/dtos/AuthSessionDTO';
import type { ITokenService } from '@application/ports/ITokenService';
import type { AuthSessionService } from '@application/services/AuthSessionService';
import { isRefreshTokenActive } from '@domain/entities/RefreshToken';
import { InvalidRefreshTokenError } from '@domain/errors/AuthErrors';
import type { IRefreshTokenRepository } from '@domain/repositories/IRefreshTokenRepository';
import type { ITrainerRepository } from '@domain/repositories/ITrainerRepository';

/**
 * Troca um refresh token válido por um par novo (rotação).
 * O token usado é revogado na hora, então cada refresh token vale uma vez só.
 */
export class RefreshSessionUseCase {
  constructor(
    private readonly refreshTokenRepository: IRefreshTokenRepository,
    private readonly trainerRepository: ITrainerRepository,
    private readonly tokenService: ITokenService,
    private readonly sessionService: AuthSessionService,
  ) {}

  async execute(refreshToken: string): Promise<AuthSessionDTO> {
    const stored = await this.refreshTokenRepository.findByTokenHash(
      this.tokenService.hashRefreshToken(refreshToken),
    );
    if (!stored) {
      throw new InvalidRefreshTokenError();
    }

    if (stored.revokedAt !== null) {
      // token que já foi usado aparecendo de novo = provavelmente foi roubado.
      // Derruba todas as sessões do treinador por segurança.
      await this.refreshTokenRepository.revokeAllForTrainer(stored.trainerId);
      throw new InvalidRefreshTokenError();
    }

    if (!isRefreshTokenActive(stored)) {
      throw new InvalidRefreshTokenError();
    }

    const trainer = await this.trainerRepository.findById(stored.trainerId);
    if (!trainer) {
      throw new InvalidRefreshTokenError();
    }

    await this.refreshTokenRepository.revoke(stored.id);
    // emite com o role atual do banco, então mudança de perfil vale no próximo refresh
    return this.sessionService.issue(trainer);
  }
}
