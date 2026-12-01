import type { Role } from '@domain/value-objects/Role';

export interface AccessTokenPayload {
  /** id do treinador */
  sub: string;
  role: Role;
}

export interface ITokenService {
  /** duração do access token, em segundos */
  readonly accessTokenTtl: number;
  signAccessToken(payload: AccessTokenPayload): string;
  /** null se o token for inválido, adulterado ou expirado */
  verifyAccessToken(token: string): AccessTokenPayload | null;
  generateRefreshToken(): string;
  hashRefreshToken(token: string): string;
}
