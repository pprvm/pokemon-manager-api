import type { PrismaClient } from '@prisma/client';
import type { RefreshToken, RefreshTokenProps } from '@domain/entities/RefreshToken';
import type { IRefreshTokenRepository } from '@domain/repositories/IRefreshTokenRepository';

export class PrismaRefreshTokenRepository implements IRefreshTokenRepository {
  constructor(private readonly prisma: PrismaClient) {}

  create(data: RefreshTokenProps): Promise<RefreshToken> {
    return this.prisma.refreshToken.create({ data });
  }

  findByTokenHash(tokenHash: string): Promise<RefreshToken | null> {
    return this.prisma.refreshToken.findUnique({ where: { tokenHash } });
  }

  async revoke(id: string): Promise<void> {
    await this.prisma.refreshToken.update({ where: { id }, data: { revokedAt: new Date() } });
  }

  async revokeAllForTrainer(trainerId: string): Promise<void> {
    await this.prisma.refreshToken.updateMany({
      where: { trainerId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
  }
}
