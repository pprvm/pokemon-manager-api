-- CreateEnum
CREATE TYPE "trainer_role" AS ENUM ('TRAINER', 'GYM_LEADER', 'ADMIN');

-- AlterTable
-- Treinadores cadastrados na entrega 2 não tinham senha. Eles ficam com hash vazio
-- (não conseguem fazer login) e o default é removido logo em seguida, então todo
-- treinador novo precisa vir com senha.
ALTER TABLE "trainers" ADD COLUMN     "password_hash" TEXT NOT NULL DEFAULT '',
ADD COLUMN     "role" "trainer_role" NOT NULL DEFAULT 'TRAINER';
ALTER TABLE "trainers" ALTER COLUMN "password_hash" DROP DEFAULT;

-- CreateTable
CREATE TABLE "refresh_tokens" (
    "id" UUID NOT NULL,
    "trainer_id" UUID NOT NULL,
    "token_hash" VARCHAR(64) NOT NULL,
    "expires_at" TIMESTAMP(3) NOT NULL,
    "revoked_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "refresh_tokens_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "refresh_tokens_token_hash_key" ON "refresh_tokens"("token_hash");

-- CreateIndex
CREATE INDEX "refresh_tokens_trainer_id_idx" ON "refresh_tokens"("trainer_id");

-- AddForeignKey
ALTER TABLE "refresh_tokens" ADD CONSTRAINT "refresh_tokens_trainer_id_fkey" FOREIGN KEY ("trainer_id") REFERENCES "trainers"("id") ON DELETE CASCADE ON UPDATE CASCADE;
