import type { ITokenService } from '@application/ports/ITokenService';
import type { IRefreshTokenRepository } from '@domain/repositories/IRefreshTokenRepository';

export class LogoutUseCase {
  constructor(
    private readonly refreshTokenRepository: IRefreshTokenRepository,
    private readonly tokenService: ITokenService,
  ) {}

  /** Idempotente: token inexistente ou já revogado não gera erro. */
  async execute(refreshToken: string): Promise<void> {
    const stored = await this.refreshTokenRepository.findByTokenHash(
      this.tokenService.hashRefreshToken(refreshToken),
    );
    if (stored && stored.revokedAt === null) {
      await this.refreshTokenRepository.revoke(stored.id);
    }
  }
}
