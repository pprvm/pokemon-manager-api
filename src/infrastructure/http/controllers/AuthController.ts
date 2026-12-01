import type { Request, Response } from 'express';
import type { LoginUseCase } from '@application/use-cases/auth/LoginUseCase';
import type { LogoutUseCase } from '@application/use-cases/auth/LogoutUseCase';
import type { RefreshSessionUseCase } from '@application/use-cases/auth/RefreshSessionUseCase';
import type { CreateTrainerUseCase } from '@application/use-cases/trainer/CreateTrainerUseCase';
import { loginSchema, refreshTokenSchema, registerSchema } from '../schemas/auth.schemas';

interface AuthUseCases {
  createTrainer: CreateTrainerUseCase;
  login: LoginUseCase;
  refresh: RefreshSessionUseCase;
  logout: LogoutUseCase;
}

export class AuthController {
  constructor(private readonly useCases: AuthUseCases) {}

  register = async (req: Request, res: Response) => {
    const body = registerSchema.parse(req.body);
    // pelo registro público o papel é sempre TRAINER
    const trainer = await this.useCases.createTrainer.execute({ ...body, role: 'TRAINER' });
    return res.status(201).json(trainer);
  };

  login = async (req: Request, res: Response) => {
    const body = loginSchema.parse(req.body);
    const session = await this.useCases.login.execute(body);
    return res.json(session);
  };

  refresh = async (req: Request, res: Response) => {
    const { refreshToken } = refreshTokenSchema.parse(req.body);
    const session = await this.useCases.refresh.execute(refreshToken);
    return res.json(session);
  };

  logout = async (req: Request, res: Response) => {
    const { refreshToken } = refreshTokenSchema.parse(req.body);
    await this.useCases.logout.execute(refreshToken);
    return res.status(204).send();
  };
}
