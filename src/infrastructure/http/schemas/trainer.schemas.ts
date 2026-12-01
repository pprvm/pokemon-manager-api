import { z } from 'zod';
import { ROLES } from '@domain/value-objects/Role';
import { registerSchema } from './auth.schemas';

const roleSchema = z.enum(ROLES, { error: `role deve ser um de: ${ROLES.join(', ')}` });

/** cadastro feito por um ADMIN: igual ao registro, mas pode escolher o papel */
export const createTrainerSchema = registerSchema.extend({
  role: roleSchema.optional(),
});

export const changeRoleSchema = z.strictObject({
  role: roleSchema,
});

export const capturePokemonSchema = z.strictObject({
  pokemonName: z
    .string()
    .trim()
    .min(1, 'Informe o nome do pokémon')
    .max(50)
    .regex(/^[a-zA-Z0-9-]+$/, 'Use o nome como na Pokédex (ex: pikachu, mr-mime)'),
  nickname: z.string().trim().max(30).nullish(),
});
