import type { RefreshToken, RefreshTokenProps } from '@domain/entities/RefreshToken';

export interface IRefreshTokenRepository {
  create(data: RefreshTokenProps): Promise<RefreshToken>;
  findByTokenHash(tokenHash: string): Promise<RefreshToken | null>;
  revoke(id: string): Promise<void>;
  revokeAllForTrainer(trainerId: string): Promise<void>;
}
