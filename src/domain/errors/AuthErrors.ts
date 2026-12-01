import { AppError } from '@shared/errors/AppError';

export class InvalidCredentialsError extends AppError {
  constructor() {
    // mensagem genérica de propósito: não revela se o e-mail existe
    super('E-mail ou senha inválidos', 401, 'INVALID_CREDENTIALS');
  }
}

export class UnauthorizedError extends AppError {
  constructor(message = 'Token de acesso ausente ou inválido') {
    super(message, 401, 'UNAUTHORIZED');
  }
}

export class InvalidRefreshTokenError extends AppError {
  constructor() {
    super(
      'Refresh token inválido ou expirado. Faça login novamente.',
      401,
      'INVALID_REFRESH_TOKEN',
    );
  }
}

export class ForbiddenError extends AppError {
  constructor(message = 'Você não tem permissão para esta ação') {
    super(message, 403, 'FORBIDDEN');
  }
}
