import { randomUUID } from 'node:crypto';
import type { RefreshToken, RefreshTokenProps } from '@domain/entities/RefreshToken';
import type { IRefreshTokenRepository } from '@domain/repositories/IRefreshTokenRepository';

export class InMemoryRefreshTokenRepository implements IRefreshTokenRepository {
  public items: RefreshToken[] = [];

  create(data: RefreshTokenProps): Promise<RefreshToken> {
    const token: RefreshToken = {
      ...data,
      id: randomUUID(),
      revokedAt: null,
      createdAt: new Date(),
    };
    this.items.push(token);
    return Promise.resolve({ ...token });
  }

  findByTokenHash(tokenHash: string): Promise<RefreshToken | null> {
    const found = this.items.find((t) => t.tokenHash === tokenHash);
    return Promise.resolve(found ? { ...found } : null);
  }

  revoke(id: string): Promise<void> {
    const token = this.items.find((t) => t.id === id);
    if (token) token.revokedAt = new Date();
    return Promise.resolve();
  }

  revokeAllForTrainer(trainerId: string): Promise<void> {
    const now = new Date();
    for (const token of this.items) {
      if (token.trainerId === trainerId && token.revokedAt === null) {
        token.revokedAt = now;
      }
    }
    return Promise.resolve();
  }
}
