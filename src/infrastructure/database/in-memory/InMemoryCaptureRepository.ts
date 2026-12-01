import { randomUUID } from 'node:crypto';
import type { Capture, CaptureProps } from '@domain/entities/Capture';
import type { ICaptureRepository } from '@domain/repositories/ICaptureRepository';

export class InMemoryCaptureRepository implements ICaptureRepository {
  public items: Capture[] = [];

  create(data: CaptureProps): Promise<Capture> {
    const capture: Capture = {
      ...data,
      types: [...data.types],
      baseStats: { ...data.baseStats },
      id: randomUUID(),
      capturedAt: new Date(),
    };
    this.items.push(capture);
    return Promise.resolve({ ...capture });
  }

  findById(id: string): Promise<Capture | null> {
    const found = this.items.find((c) => c.id === id);
    return Promise.resolve(found ? { ...found } : null);
  }

  findByTrainerId(trainerId: string): Promise<Capture[]> {
    return Promise.resolve(
      this.items.filter((c) => c.trainerId === trainerId).map((c) => ({ ...c })),
    );
  }

  countByTrainerId(trainerId: string): Promise<number> {
    return Promise.resolve(this.items.filter((c) => c.trainerId === trainerId).length);
  }

  delete(id: string): Promise<void> {
    this.items = this.items.filter((c) => c.id !== id);
    return Promise.resolve();
  }
}
