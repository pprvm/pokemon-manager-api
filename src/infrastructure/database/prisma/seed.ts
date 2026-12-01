import 'dotenv/config';
import bcrypt from 'bcryptjs';
import { initialPokemons } from '@infra/database/in-memory/seed';
import { createPrismaClient } from './client';

/**
 * Popula o catálogo e cria o ADMIN inicial. É idempotente (upsert), então pode
 * rodar toda vez que o container sobe sem duplicar nada.
 * Dev: npm run db:seed | Produção: node dist/infrastructure/database/prisma/seed.js
 */
const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) {
  console.error('DATABASE_URL não definida');
  process.exit(1);
}

const prisma = createPrismaClient(databaseUrl);

async function seedCatalog() {
  for (const { baseStats, ...pokemon } of initialPokemons) {
    await prisma.pokemon.upsert({
      where: { pokedexNumber: pokemon.pokedexNumber },
      update: {},
      create: { ...pokemon, ...baseStats },
    });
  }
  console.info(`Catálogo: ${initialPokemons.length} pokémons`);
}

// Sem um ADMIN inicial ninguém conseguiria promover outros treinadores
async function seedAdmin() {
  const email = process.env.SEED_ADMIN_EMAIL;
  const password = process.env.SEED_ADMIN_PASSWORD;
  if (!email || !password) {
    console.info('SEED_ADMIN_EMAIL/SEED_ADMIN_PASSWORD não definidos, admin não criado');
    return;
  }

  const passwordHash = await bcrypt.hash(password, Number(process.env.BCRYPT_ROUNDS ?? 10));
  await prisma.trainer.upsert({
    where: { email },
    update: {},
    create: { name: 'Administrador', email, passwordHash, role: 'ADMIN' },
  });
  console.info(`Admin: ${email}`);
}

async function main() {
  await seedCatalog();
  await seedAdmin();
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
