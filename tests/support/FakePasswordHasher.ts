import type { IPasswordHasher } from '@application/ports/IPasswordHasher';

/** "Hash" previsível e instantâneo para testes unitários (o bcrypt real é lento de propósito). */
export class FakePasswordHasher implements IPasswordHasher {
  hash(plain: string): Promise<string> {
    return Promise.resolve(`hashed:${plain}`);
  }

  compare(plain: string, hash: string): Promise<boolean> {
    return Promise.resolve(hash === `hashed:${plain}`);
  }
}
