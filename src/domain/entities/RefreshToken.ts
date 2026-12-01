/**
 * Sessão de refresh. O token em si só existe com o cliente;
 * no banco fica apenas o hash (SHA-256), igual se faz com senha.
 */
export interface RefreshToken {
  id: string;
  trainerId: string;
  tokenHash: string;
  expiresAt: Date;
  revokedAt: Date | null;
  createdAt: Date;
}

export type RefreshTokenProps = Pick<RefreshToken, 'trainerId' | 'tokenHash' | 'expiresAt'>;

export function isRefreshTokenActive(token: RefreshToken, now = new Date()): boolean {
  return token.revokedAt === null && token.expiresAt > now;
}
