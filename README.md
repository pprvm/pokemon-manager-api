# 🎮 PokéManager API

![CI](https://img.shields.io/github/actions/workflow/status/pprvm/pokemon-manager-api/ci.yml?branch=main&label=CI)
![License](https://img.shields.io/badge/license-MIT-blue)
![TypeScript](https://img.shields.io/badge/TypeScript-5.9-blue)
![Node](https://img.shields.io/badge/node-%3E%3D20-green)

API REST para gerenciar um catálogo de pokémons, treinadores e seus times.
Trabalho da disciplina de Tópicos em Engenharia de Software (UFF - Rio das Ostras).

🔗 **URL de produção:** [https://SEU-APP.onrender.com](https://pokemanager-api-bky8.onrender.com)
📖 **Documentação Swagger:** [https://SEU-APP.onrender.com/api/docs](https://pokemanager-api-bky8.onrender.com/api/docs/)

> O plano gratuito do Render "dorme" depois de um tempo sem acesso, então a primeira requisição
> pode levar uns 50 segundos.

## Stack

- Node.js 20+ e TypeScript (strict)
- Express 5
- PostgreSQL + Prisma ORM
- Zod para validação
- Axios para consumir a [PokéAPI](https://pokeapi.co)
- JWT (jsonwebtoken) + bcrypt (bcryptjs) para autenticação
- Helmet, CORS e express-rate-limit
- Swagger UI (OpenAPI 3.0)
- Vitest + Supertest (testes unitários e E2E)
- Docker (multi-stage) e Docker Compose
- GitHub Actions (CI/CD), Render (API) e Neon (PostgreSQL)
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
└── migrations/
tests/
├── unit/            # casos de uso isolados, com repositórios in-memory
├── e2e/             # rotas HTTP com Supertest contra um banco de teste
└── support/         # fakes (PokéAPI, hasher) e factories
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

## 🚀 Como executar localmente

### Com Docker (API + banco)

Pré-requisito: Docker e Docker Compose.

```bash
# 1. Clone o repositório
git clone https://github.com/pprvm/pokemon-manager-api.git
cd pokemon-manager-api

# 2. Configure as variáveis de ambiente
cp .env.example .env

# 3. Suba a API e o PostgreSQL
docker compose up -d
```

O container da API aplica as migrations e roda o seed sozinho ao subir. A API fica em
`http://localhost:3333` e o Swagger em `http://localhost:3333/api/docs`.

Usuário ADMIN criado pelo seed: `admin@pokemanager.dev` / `Admin12345` (mude em produção).

> Se você já tem um PostgreSQL instalado usando a porta 5432, coloque `DB_HOST_PORT=5433` no `.env`
> (e `localhost:5433` no `DATABASE_URL`).

### Sem Docker para a API (modo desenvolvimento)

```bash
npm install
cp .env.example .env
docker compose up -d db     # só o banco
npm run db:deploy           # migrations
npm run db:seed             # catálogo + ADMIN
npm run dev
```

## 🧪 Testes

```bash
npm test              # unitários (não precisam de banco)
npm run test:e2e      # E2E com Supertest (precisa do Postgres rodando)
npm run test:coverage # unitários com relatório de cobertura
```

- **Unitários:** testam os casos de uso isolados, usando os repositórios in-memory
  (`InMemoryTrainerRepository`, `InMemoryCaptureRepository`...) e uma PokéAPI falsa. Cobrem, por
  exemplo, o limite de 6 pokémons, o hash de senha, a rotação do refresh token e as regras de RBAC.
- **E2E:** sobem o app Express de verdade com Supertest e um banco PostgreSQL separado
  (`pokemanager_test`, criado e migrado automaticamente). Testam register, login, refresh, catch,
  listagem do time, soltar pokémon, RBAC, headers do Helmet e rate limit.

## ⚙️ CI/CD

O workflow [`.github/workflows/ci.yml`](.github/workflows/ci.yml) roda a cada push e pull request:

1. **Qualidade:** ESLint, Prettier e typecheck.
2. **Testes:** unitários com cobertura e E2E contra um PostgreSQL do próprio GitHub Actions.
3. **Docker:** build da imagem de produção.
4. **Deploy:** em push na `main`, se tudo passou, dispara o deploy hook do Render.

## ☁️ Deploy

- **API:** Render, usando o `Dockerfile` (blueprint em [`render.yaml`](render.yaml)).
- **Banco:** PostgreSQL no Neon.
- A cada deploy o container aplica as migrations pendentes e roda o seed (idempotente).

A imagem Docker usa multi-stage build: um estágio compila o TypeScript e outro instala só as
dependências de produção. A imagem final não tem código-fonte TS nem devDependencies e roda com o
usuário `node` (não root).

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

| Script                  | O que faz                         |
| ----------------------- | --------------------------------- |
| `npm run dev`           | servidor em modo watch            |
| `npm run build`         | gera o Prisma Client e compila    |
| `npm start`             | roda a versão compilada           |
| `npm test`              | testes unitários                  |
| `npm run test:e2e`      | testes E2E (precisa do banco)     |
| `npm run test:all`      | unitários + E2E                   |
| `npm run test:coverage` | unitários com cobertura           |
| `npm run typecheck`     | checagem de tipos                 |
| `npm run lint`          | ESLint                            |
| `npm run format`        | formata o código com Prettier     |
| `npm run db:migrate`    | cria/aplica migrations (dev)      |
| `npm run db:deploy`     | aplica as migrations existentes   |
| `npm run db:seed`       | popula o catálogo + usuário ADMIN |
| `npm run db:studio`     | abre o Prisma Studio              |

## 📄 Licença

MIT. Veja o arquivo [LICENSE](LICENSE).
