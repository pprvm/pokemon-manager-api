import type { Capture, CaptureProps } from '@domain/entities/Capture';

export interface ICaptureRepository {
  create(data: CaptureProps): Promise<Capture>;
  findById(id: string): Promise<Capture | null>;
  findByTrainerId(trainerId: string): Promise<Capture[]>;
  countByTrainerId(trainerId: string): Promise<number>;
  delete(id: string): Promise<void>;
}
