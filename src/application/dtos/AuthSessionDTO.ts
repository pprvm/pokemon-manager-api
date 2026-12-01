import type { TrainerDTO } from './TrainerDTO';

export interface AuthSessionDTO {
  tokenType: 'Bearer';
  accessToken: string;
  /** segundos até o access token expirar */
  expiresIn: number;
  refreshToken: string;
  trainer: TrainerDTO;
}
