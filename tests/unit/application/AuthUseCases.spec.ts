import { beforeEach, describe, expect, it } from 'vitest';
import { AuthSessionService } from '@application/services/AuthSessionService';
import { LoginUseCase } from '@application/use-cases/auth/LoginUseCase';
import { LogoutUseCase } from '@application/use-cases/auth/LogoutUseCase';
import { RefreshSessionUseCase } from '@application/use-cases/auth/RefreshSessionUseCase';
import { InvalidCredentialsError, InvalidRefreshTokenError } from '@domain/errors/AuthErrors';
import { InMemoryRefreshTokenRepository } from '@infra/database/in-memory/InMemoryRefreshTokenRepository';
import { InMemoryTrainerRepository } from '@infra/database/in-memory/InMemoryTrainerRepository';
import { JwtTokenService } from '@infra/providers/JwtTokenService';
import { makeTrainerProps } from '@tests/support/factories';
import { FakePasswordHasher } from '@tests/support/FakePasswordHasher';

describe('Autenticação (login, refresh e logout)', () => {
  let trainers: InMemoryTrainerRepository;
  let refreshTokens: InMemoryRefreshTokenRepository;
  let tokenService: JwtTokenService;
  let login: LoginUseCase;
  let refresh: RefreshSessionUseCase;
  let logout: LogoutUseCase;

  beforeEach(async () => {
    trainers = new InMemoryTrainerRepository();
    refreshTokens = new InMemoryRefreshTokenRepository();
    tokenService = new JwtTokenService('segredo-de-teste-com-mais-de-32-caracteres', 900);
    const sessions = new AuthSessionService(tokenService, refreshTokens, 7);
    const hasher = new FakePasswordHasher();

    login = new LoginUseCase(trainers, hasher, sessions);
    refresh = new RefreshSessionUseCase(refreshTokens, trainers, tokenService, sessions);
    logout = new LogoutUseCase(refreshTokens, tokenService);

    await trainers.create(makeTrainerProps());
  });

  describe('login', () => {
    it('devolve access token válido e refresh token', async () => {
      const session = await login.execute({ email: 'ash@pallet.com', password: 'pikachu123' });

      expect(session.tokenType).toBe('Bearer');
      expect(session.expiresIn).toBe(900);
      expect(session.trainer).not.toHaveProperty('passwordHash');
      expect(tokenService.verifyAccessToken(session.accessToken)).toEqual({
        sub: session.trainer.id,
        role: 'TRAINER',
      });
      // no "banco" fica só o hash do refresh token
      expect(refreshTokens.items[0]?.tokenHash).toBe(
        tokenService.hashRefreshToken(session.refreshToken),
      );
    });

    it('senha errada e e-mail inexistente dão o mesmo erro', async () => {
      await expect(
        login.execute({ email: 'ash@pallet.com', password: 'errada123' }),
      ).rejects.toBeInstanceOf(InvalidCredentialsError);
      await expect(
        login.execute({ email: 'ninguem@pallet.com', password: 'pikachu123' }),
      ).rejects.toBeInstanceOf(InvalidCredentialsError);
    });

    it('treinador antigo sem senha não consegue logar', async () => {
      await trainers.create(makeTrainerProps({ email: 'antigo@pallet.com', passwordHash: '' }));
      await expect(
        login.execute({ email: 'antigo@pallet.com', password: '' }),
      ).rejects.toBeInstanceOf(InvalidCredentialsError);
    });
  });

  describe('refresh', () => {
    it('troca o refresh token por um par novo e invalida o antigo', async () => {
      const first = await login.execute({ email: 'ash@pallet.com', password: 'pikachu123' });
      const second = await refresh.execute(first.refreshToken);

      expect(second.refreshToken).not.toBe(first.refreshToken);
      await expect(refresh.execute(first.refreshToken)).rejects.toBeInstanceOf(
        InvalidRefreshTokenError,
      );
    });

    it('reuso de token já usado derruba todas as sessões', async () => {
      const first = await login.execute({ email: 'ash@pallet.com', password: 'pikachu123' });
      const second = await refresh.execute(first.refreshToken);

      await expect(refresh.execute(first.refreshToken)).rejects.toThrow();
      // o token "legítimo" mais novo também foi revogado
      await expect(refresh.execute(second.refreshToken)).rejects.toBeInstanceOf(
        InvalidRefreshTokenError,
      );
    });

    it('rejeita token expirado', async () => {
      const session = await login.execute({ email: 'ash@pallet.com', password: 'pikachu123' });
      const stored = refreshTokens.items[0];
      if (stored) stored.expiresAt = new Date(Date.now() - 1000);

      await expect(refresh.execute(session.refreshToken)).rejects.toBeInstanceOf(
        InvalidRefreshTokenError,
      );
    });

    it('rejeita token inventado', async () => {
      await expect(refresh.execute('token-que-nao-existe')).rejects.toBeInstanceOf(
        InvalidRefreshTokenError,
      );
    });
  });

  it('logout revoga o refresh token', async () => {
    const session = await login.execute({ email: 'ash@pallet.com', password: 'pikachu123' });
    await logout.execute(session.refreshToken);

    await expect(refresh.execute(session.refreshToken)).rejects.toBeInstanceOf(
      InvalidRefreshTokenError,
    );
  });
});
