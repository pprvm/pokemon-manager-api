import 'dotenv/config';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';
import { initialPokemons } from '../src/infrastructure/database/in-memory/seed';

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }),
});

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
