import jwt from 'jsonwebtoken';
import { describe, expect, it } from 'vitest';
import { JwtTokenService } from '@infra/providers/JwtTokenService';

const SECRET = 'segredo-de-teste-com-mais-de-32-caracteres';

describe('JwtTokenService', () => {
  const service = new JwtTokenService(SECRET, 900);

  it('assina e verifica o access token', () => {
    const token = service.signAccessToken({ sub: 'abc', role: 'GYM_LEADER' });
    expect(service.verifyAccessToken(token)).toEqual({ sub: 'abc', role: 'GYM_LEADER' });
  });

  it('rejeita token assinado com outro segredo', () => {
    const other = new JwtTokenService('outro-segredo-tambem-com-mais-de-32-chars', 900);
    const token = other.signAccessToken({ sub: 'abc', role: 'ADMIN' });
    expect(service.verifyAccessToken(token)).toBeNull();
  });

  it('rejeita token expirado', () => {
    const expired = new JwtTokenService(SECRET, -10).signAccessToken({ sub: 'abc', role: 'ADMIN' });
    expect(service.verifyAccessToken(expired)).toBeNull();
  });

  it('rejeita token com role adulterado ou sem algoritmo', () => {
    const fakeRole = jwt.sign({ role: 'SUPER_ADMIN' }, SECRET, {
      subject: 'abc',
      issuer: 'pokemanager-api',
    });
    expect(service.verifyAccessToken(fakeRole)).toBeNull();

    const unsigned = jwt.sign({ role: 'ADMIN' }, '', { algorithm: 'none', subject: 'abc' });
    expect(service.verifyAccessToken(unsigned)).toBeNull();
  });

  it('refresh tokens são aleatórios e o hash é determinístico', () => {
    const a = service.generateRefreshToken();
    const b = service.generateRefreshToken();
    expect(a).not.toBe(b);
    expect(service.hashRefreshToken(a)).toBe(service.hashRefreshToken(a));
    expect(service.hashRefreshToken(a)).toHaveLength(64);
  });
});
