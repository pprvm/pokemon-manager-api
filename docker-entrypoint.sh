#!/bin/sh
# Sobe a API em produção: aplica migrations pendentes, roda o seed (idempotente)
# e inicia o servidor. O "exec" faz o node receber o SIGTERM direto do Docker.
set -e

echo "Aplicando migrations..."
npx prisma migrate deploy

echo "Rodando seed..."
node dist/infrastructure/database/prisma/seed.js

echo "Iniciando a API..."
exec node dist/main/server.js
