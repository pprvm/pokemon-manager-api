# PokéManager API

API REST para gerenciar um catálogo de pokémons, treinadores e seus times.
Trabalho da disciplina de Tópicos em Engenharia de Software (UFF - Rio das Ostras).

## Stack

- Node.js 20+ e TypeScript (strict)
- Express 5
- PostgreSQL + Prisma ORM
- Zod para validação
- Axios para consumir a [PokéAPI](https://pokeapi.co)
- JWT (jsonwebtoken) + bcrypt (bcryptjs) para autenticação
- Helmet, CORS e express-rate-limit
- Swagger UI (OpenAPI 3.0)
- ESLint + Prettier

## Estrutura

O projeto segue Clean Architecture, separado em camadas:

```
src/
├── domain/          # entidades, regras, erros e contratos (repositórios e gateway)
├── application/     # casos de uso, DTOs de saída e portas (hasher, tokens)
├── infrastructure/  # implementações concretas
│   ├── database/    #   repositórios in-memory e Prisma
│   ├── providers/   #   gateway da PokéAPI, bcrypt e JWT
│   └── http/        #   controllers, rotas, schemas Zod, middlewares e docs
├── main/            # composition root, app e server
└── shared/          # AppError, base de todos os erros tratados
prisma/
├── schema.prisma
├── migrations/
└── seed.ts
```

O domínio e os casos de uso só conhecem as interfaces (`IPokemonRepository`, `ITrainerRepository`,
`ICaptureRepository` e `IPokeApiGateway`). Quem escolhe a implementação é o `main/container.ts`.
Na entrega 1 o catálogo rodava com o `InMemoryPokemonRepository`; na entrega 2 ele foi trocado pelo
`PrismaPokemonRepository` sem nenhuma alteração no domínio.

## Banco de dados

Tabelas: `pokemons` (catálogo local), `trainers`, `captures` (pokémons capturados por cada treinador)
e `refresh_tokens` (sessões de login).

- Os tipos são um `ENUM` do Postgres (`pokemon_type`), então tipo inválido não entra nem por fora da API.
- Os atributos base ficam em colunas `SMALLINT` separadas.
- Quando um pokémon é capturado, os dados da PokéAPI são salvos na própria captura. Assim o time
  pode ser listado mesmo se a PokéAPI estiver fora do ar.
- A regra de no máximo 6 pokémons por treinador é validada no caso de uso **e** num trigger
  (`captures_team_size_limit`), que trava a linha do treinador antes de contar. Isso evita que duas
  capturas simultâneas passem do limite.

## Autenticação e segurança

- **Senhas** são salvas com hash bcrypt. O hash nunca sai da API: todas as respostas passam pelo
  `TrainerDTO`, que lista explicitamente os campos públicos.
- **Login** devolve um `accessToken` (JWT, 15 min) e um `refreshToken` (7 dias). Rotas protegidas
  exigem o header `Authorization: Bearer <accessToken>`.
- **Refresh com rotação:** cada refresh token vale uma vez só. Se um token já usado aparecer de novo,
  todas as sessões do treinador são derrubadas (sinal de token roubado). No banco fica só o hash
  SHA-256 do refresh token.
- **Papéis (RBAC):** `TRAINER` (padrão), `GYM_LEADER` e `ADMIN`.
  - Alterar o catálogo (`POST/PUT/DELETE /pokemons`) e mudar papéis exige `GYM_LEADER` ou `ADMIN`.
  - Ninguém muda o próprio papel, e só `ADMIN` concede ou remove `ADMIN`.
  - O seed cria um `ADMIN` inicial (`SEED_ADMIN_EMAIL` / `SEED_ADMIN_PASSWORD`).
- **Hardening:** Helmet (headers de segurança), CORS configurável, rate limit geral (100 req / 15 min)
  e um bem menor nas rotas de login/registro (10 / 15 min) contra força bruta.
- **`.env` validado com Zod** na inicialização: se faltar variável ou tiver valor inválido, o servidor
  nem sobe e mostra o que está errado.

No Swagger: faça `POST /auth/login`, copie o `accessToken`, clique em **Authorize** e cole o token.

## Rodando localmente

Pré-requisitos: Node 20+ e Docker (ou um PostgreSQL rodando na máquina).

```bash
npm install
cp .env.example .env

# sobe o Postgres
docker compose up -d

# aplica as migrations e popula o catálogo + usuário ADMIN
npm run db:deploy
npm run db:seed

npm run dev
```

A API sobe em `http://localhost:3333` e a documentação fica em `http://localhost:3333/api/docs`.

## Endpoints

| Método | Rota                                   | Acesso             | Descrição                         |
| ------ | -------------------------------------- | ------------------ | --------------------------------- |
| POST   | `/api/v1/auth/register`                | público            | Cadastro com senha                |
| POST   | `/api/v1/auth/login`                   | público            | Retorna JWT + refresh token       |
| POST   | `/api/v1/auth/refresh`                 | público            | Renova a sessão                   |
| POST   | `/api/v1/auth/logout`                  | público            | Revoga o refresh token            |
| GET    | `/api/v1/me`                           | logado             | Perfil do treinador logado        |
| GET    | `/api/v1/me/team`                      | logado             | Time do treinador logado          |
| POST   | `/api/v1/me/team/catch`                | logado             | Captura (treinador vem do token)  |
| DELETE | `/api/v1/me/team/:captureId`           | logado (dono)      | Solta um pokémon                  |
| GET    | `/api/v1/pokemons`                     | público            | Lista o catálogo (`?type=&name=`) |
| GET    | `/api/v1/pokemons/:id`                 | público            | Busca por id                      |
| POST   | `/api/v1/pokemons`                     | GYM_LEADER / ADMIN | Cadastra no catálogo              |
| PUT    | `/api/v1/pokemons/:id`                 | GYM_LEADER / ADMIN | Atualiza (parcial)                |
| DELETE | `/api/v1/pokemons/:id`                 | GYM_LEADER / ADMIN | Remove                            |
| GET    | `/api/v1/pokedex/search?name=pikachu`  | público            | Consulta direto na PokéAPI        |
| POST   | `/api/v1/trainers`                     | ADMIN              | Cadastra escolhendo o papel       |
| POST   | `/api/v1/trainers/:trainerId/captures` | logado (o próprio) | Captura (máx. 6 no time)          |
| GET    | `/api/v1/trainers/:trainerId/team`     | público            | Time de um treinador              |
| PATCH  | `/api/v1/trainers/:id/role`            | GYM_LEADER / ADMIN | Altera o papel                    |

Exemplo de fluxo:

```bash
# login
curl -X POST http://localhost:3333/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{ "email": "ash@pallet.com", "password": "pikachu123" }'

# captura usando o accessToken retornado
curl -X POST http://localhost:3333/api/v1/me/team/catch \
  -H "Authorization: Bearer <accessToken>" \
  -H "Content-Type: application/json" \
  -d '{ "pokemonName": "pikachu", "nickname": "Pika" }'
```

### Erros

Todos os erros seguem o mesmo formato, montado pelo middleware global:

```json
{
  "error": "TEAM_FULL",
  "message": "O time já está completo: um treinador pode ter no máximo 6 pokémons"
}
```

Erros de validação (Zod) voltam com `400` e a lista de campos em `details`.

## Scripts

| Script               | O que faz                             |
| -------------------- | ------------------------------------- |
| `npm run dev`        | servidor em modo watch                |
| `npm run build`      | gera o Prisma Client e compila        |
| `npm start`          | roda a versão compilada               |
| `npm run typecheck`  | checagem de tipos                     |
| `npm run lint`       | ESLint                                |
| `npm run format`     | formata o código com Prettier         |
| `npm run db:migrate` | cria/aplica migrations (dev)          |
| `npm run db:deploy`  | aplica as migrations existentes       |
| `npm run db:seed`    | popula o catálogo com alguns pokémons |
| `npm run db:studio`  | abre o Prisma Studio                  |
