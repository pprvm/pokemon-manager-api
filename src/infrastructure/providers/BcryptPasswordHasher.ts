import bcrypt from 'bcryptjs';
import type { IPasswordHasher } from '@application/ports/IPasswordHasher';

// bcryptjs é a implementação em JS puro do bcrypt: mesmo algoritmo e mesmo
// formato de hash, mas sem compilar nada nativo (evita dor de cabeça no Windows)
export class BcryptPasswordHasher implements IPasswordHasher {
  constructor(private readonly rounds: number) {}

  hash(plain: string): Promise<string> {
    return bcrypt.hash(plain, this.rounds);
  }

  compare(plain: string, hash: string): Promise<boolean> {
    return bcrypt.compare(plain, hash);
  }
}
