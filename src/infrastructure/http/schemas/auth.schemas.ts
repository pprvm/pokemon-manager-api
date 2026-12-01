import { z } from 'zod';

const emailSchema = z.email('E-mail inválido').max(120);

// bcrypt só considera os primeiros 72 bytes, por isso o limite
const passwordSchema = z
  .string()
  .min(8, 'A senha precisa ter pelo menos 8 caracteres')
  .max(72, 'A senha pode ter no máximo 72 caracteres')
  .regex(/[A-Za-z]/, 'A senha precisa ter pelo menos uma letra')
  .regex(/\d/, 'A senha precisa ter pelo menos um número');

export const registerSchema = z.strictObject({
  name: z.string().trim().min(2, 'O nome precisa ter pelo menos 2 caracteres').max(80),
  email: emailSchema,
  password: passwordSchema,
});

export const loginSchema = z.strictObject({
  email: emailSchema,
  // no login não valida o formato da senha, só se veio
  password: z.string().min(1, 'Informe a senha').max(72),
});

export const refreshTokenSchema = z.strictObject({
  refreshToken: z.string().min(1, 'Informe o refreshToken').max(200),
});
