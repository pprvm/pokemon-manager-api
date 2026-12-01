import path from 'node:path';
import { defineConfig } from 'vitest/config';

const fromRoot = (dir: string) => path.resolve(import.meta.dirname, dir);

export default defineConfig({
  // mesmos path aliases do tsconfig.json
  resolve: {
    alias: {
      '@domain': fromRoot('src/domain'),
      '@application': fromRoot('src/application'),
      '@infra': fromRoot('src/infrastructure'),
      '@main': fromRoot('src/main'),
      '@shared': fromRoot('src/shared'),
      '@tests': fromRoot('tests'),
    },
  },
  test: {
    coverage: {
      provider: 'v8',
      include: ['src/**/*.ts'],
      exclude: ['src/main/server.ts', 'src/**/docs/**', 'src/**/*.d.ts'],
    },
    projects: [
      {
        extends: true,
        test: {
          name: 'unit',
          include: ['tests/unit/**/*.spec.ts'],
        },
      },
      {
        extends: true,
        test: {
          name: 'e2e',
          include: ['tests/e2e/**/*.e2e-spec.ts'],
          globalSetup: ['tests/e2e/global-setup.ts'],
          setupFiles: ['tests/e2e/setup-env.ts'],
          // todos os arquivos usam o mesmo banco de teste, então rodam um de cada vez
          fileParallelism: false,
          hookTimeout: 60_000,
          testTimeout: 20_000,
        },
      },
    ],
  },
});
