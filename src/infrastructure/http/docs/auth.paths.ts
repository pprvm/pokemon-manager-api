// Rotas de autenticação e do treinador logado (entrega 3).
// Fica separado do openapi.ts só para o arquivo principal não ficar gigante.

const json = (ref: string) => ({
  'application/json': { schema: { $ref: `#/components/schemas/${ref}` } },
});

const errorResponse = (description: string) => ({ description, content: json('Error') });

export const bearer = [{ bearerAuth: [] }];

export const authErrors = {
  401: errorResponse('Token ausente, inválido ou expirado'),
};

export const authPaths = {
  '/auth/register': {
    post: {
      tags: ['Autenticação'],
      summary: 'Cadastro público de treinador',
      description:
        'A senha é salva com hash bcrypt. O treinador sempre começa com o papel TRAINER.',
      requestBody: { required: true, content: json('RegisterInput') },
      responses: {
        201: { description: 'Treinador criado (sem o hash da senha)', content: json('Trainer') },
        400: errorResponse('Dados inválidos'),
        409: errorResponse('E-mail já cadastrado'),
        429: errorResponse('Muitas tentativas'),
      },
    },
  },
  '/auth/login': {
    post: {
      tags: ['Autenticação'],
      summary: 'Login: retorna access token (JWT) e refresh token',
      requestBody: { required: true, content: json('LoginInput') },
      responses: {
        200: { description: 'Sessão criada', content: json('AuthSession') },
        400: errorResponse('Dados inválidos'),
        401: errorResponse('E-mail ou senha inválidos'),
        429: errorResponse('Muitas tentativas (proteção contra força bruta)'),
      },
    },
  },
  '/auth/refresh': {
    post: {
      tags: ['Autenticação'],
      summary: 'Troca o refresh token por um par novo',
      description:
        'Cada refresh token só pode ser usado uma vez (rotação). ' +
        'Se um token já usado for reapresentado, todas as sessões do treinador são encerradas.',
      requestBody: { required: true, content: json('RefreshInput') },
      responses: {
        200: { description: 'Nova sessão', content: json('AuthSession') },
        401: errorResponse('Refresh token inválido, expirado ou já usado'),
      },
    },
  },
  '/auth/logout': {
    post: {
      tags: ['Autenticação'],
      summary: 'Revoga o refresh token',
      requestBody: { required: true, content: json('RefreshInput') },
      responses: { 204: { description: 'Sessão encerrada' } },
    },
  },
  '/me': {
    get: {
      tags: ['Meu time'],
      summary: 'Dados do treinador logado',
      security: bearer,
      responses: { 200: { description: 'Perfil', content: json('Trainer') }, ...authErrors },
    },
  },
  '/me/team': {
    get: {
      tags: ['Meu time'],
      summary: 'Time do treinador logado',
      security: bearer,
      responses: { 200: { description: 'Time', content: json('Team') }, ...authErrors },
    },
  },
  '/me/team/catch': {
    post: {
      tags: ['Meu time'],
      summary: 'Captura um pokémon para o próprio time',
      description: 'O treinador vem do token JWT, não da URL.',
      security: bearer,
      requestBody: { required: true, content: json('CaptureInput') },
      responses: {
        201: { description: 'Capturado', content: json('Capture') },
        400: errorResponse('Dados inválidos'),
        ...authErrors,
        404: errorResponse('Pokémon inexistente na Pokédex'),
        422: errorResponse('Time completo (6 pokémons)'),
        503: errorResponse('PokéAPI indisponível'),
      },
    },
  },
  '/me/team/{captureId}': {
    delete: {
      tags: ['Meu time'],
      summary: 'Solta um pokémon do próprio time',
      security: bearer,
      parameters: [
        {
          name: 'captureId',
          in: 'path',
          required: true,
          schema: { type: 'string', format: 'uuid' },
        },
      ],
      responses: {
        204: { description: 'Pokémon solto' },
        ...authErrors,
        403: errorResponse('A captura pertence a outro treinador'),
        404: errorResponse('Captura não encontrada'),
      },
    },
  },
};

export const authSchemas = {
  RegisterInput: {
    type: 'object',
    required: ['name', 'email', 'password'],
    properties: {
      name: { type: 'string', example: 'Ash Ketchum' },
      email: { type: 'string', format: 'email', example: 'ash@pallet.com' },
      password: {
        type: 'string',
        minLength: 8,
        maxLength: 72,
        description: 'Mínimo 8 caracteres, com pelo menos uma letra e um número',
        example: 'pikachu123',
      },
    },
  },
  AdminCreateTrainerInput: {
    allOf: [
      { $ref: '#/components/schemas/RegisterInput' },
      {
        type: 'object',
        properties: { role: { $ref: '#/components/schemas/Role' } },
      },
    ],
  },
  LoginInput: {
    type: 'object',
    required: ['email', 'password'],
    properties: {
      email: { type: 'string', format: 'email', example: 'ash@pallet.com' },
      password: { type: 'string', example: 'pikachu123' },
    },
  },
  RefreshInput: {
    type: 'object',
    required: ['refreshToken'],
    properties: { refreshToken: { type: 'string' } },
  },
  AuthSession: {
    type: 'object',
    properties: {
      tokenType: { type: 'string', example: 'Bearer' },
      accessToken: { type: 'string', description: 'JWT para o header Authorization' },
      expiresIn: { type: 'integer', example: 900, description: 'Segundos até expirar' },
      refreshToken: { type: 'string' },
      trainer: { $ref: '#/components/schemas/Trainer' },
    },
  },
  Role: { type: 'string', enum: ['TRAINER', 'GYM_LEADER', 'ADMIN'], example: 'GYM_LEADER' },
  RoleInput: {
    type: 'object',
    required: ['role'],
    properties: { role: { $ref: '#/components/schemas/Role' } },
  },
};
