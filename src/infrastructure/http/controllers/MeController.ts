import type { Request, Response } from 'express';
import type { CapturePokemonUseCase } from '@application/use-cases/capture/CapturePokemonUseCase';
import type { ReleasePokemonUseCase } from '@application/use-cases/capture/ReleasePokemonUseCase';
import type { GetProfileUseCase } from '@application/use-cases/me/GetProfileUseCase';
import type { GetTrainerTeamUseCase } from '@application/use-cases/trainer/GetTrainerTeamUseCase';
import { getAuth } from '../middlewares/auth';
import { captureIdParamSchema } from '../schemas/common.schemas';
import { capturePokemonSchema } from '../schemas/trainer.schemas';

interface MeUseCases {
  profile: GetProfileUseCase;
  team: GetTrainerTeamUseCase;
  capture: CapturePokemonUseCase;
  release: ReleasePokemonUseCase;
}

/** Rotas do treinador logado: o id sempre vem do token, nunca da URL. */
export class MeController {
  constructor(private readonly useCases: MeUseCases) {}

  profile = async (req: Request, res: Response) => {
    const { trainerId } = getAuth(req);
    return res.json(await this.useCases.profile.execute(trainerId));
  };

  team = async (req: Request, res: Response) => {
    const { trainerId } = getAuth(req);
    return res.json(await this.useCases.team.execute(trainerId));
  };

  catch = async (req: Request, res: Response) => {
    const { trainerId } = getAuth(req);
    const { pokemonName, nickname } = capturePokemonSchema.parse(req.body);
    const capture = await this.useCases.capture.execute({ trainerId, pokemonName, nickname });
    return res.status(201).json(capture);
  };

  release = async (req: Request, res: Response) => {
    const { trainerId } = getAuth(req);
    const { captureId } = captureIdParamSchema.parse(req.params);
    await this.useCases.release.execute({ trainerId, captureId });
    return res.status(204).send();
  };
}
