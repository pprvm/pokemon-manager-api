import { createHash, randomBytes } from 'node:crypto';
import jwt from 'jsonwebtoken';
import type { AccessTokenPayload, ITokenService } from '@application/ports/ITokenService';
import { isRole } from '@domain/value-objects/Role';

const ISSUER = 'pokemanager-api';
const ALGORITHM = 'HS256';

export class JwtTokenService implements ITokenService {
  constructor(
    private readonly secret: string,
    readonly accessTokenTtl: number,
  ) {}

  signAccessToken({ sub, role }: AccessTokenPayload): string {
    return jwt.sign({ role }, this.secret, {
      subject: sub,
      expiresIn: this.accessTokenTtl,
      issuer: ISSUER,
      algorithm: ALGORITHM,
    });
  }

  verifyAccessToken(token: string): AccessTokenPayload | null {
    try {
      // fixar o algoritmo evita o ataque do "alg: none" / troca de algoritmo
      const decoded = jwt.verify(token, this.secret, { algorithms: [ALGORITHM], issuer: ISSUER });
      if (typeof decoded === 'string' || !decoded.sub || !isRole(decoded.role)) {
        return null;
      }
      return { sub: decoded.sub, role: decoded.role };
    } catch {
      return null;
    }
  }

  generateRefreshToken(): string {
    return randomBytes(48).toString('base64url');
  }

  hashRefreshToken(token: string): string {
    return createHash('sha256').update(token).digest('hex');
  }
}
