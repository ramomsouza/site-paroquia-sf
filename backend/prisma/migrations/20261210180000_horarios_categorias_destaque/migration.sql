-- CreateEnum
CREATE TYPE "tipo_horario" AS ENUM ('MISSA', 'CONFISSAO', 'ADORACAO', 'SECRETARIA', 'OUTRO');

-- AlterTable
ALTER TABLE "artigos" ADD COLUMN "destaque" BOOLEAN NOT NULL DEFAULT false;

-- CreateTable
CREATE TABLE "horarios" (
    "id" UUID NOT NULL,
    "tipo" "tipo_horario" NOT NULL,
    "dia_semana" SMALLINT NOT NULL,
    "hora_inicio" VARCHAR(5) NOT NULL,
    "hora_fim" VARCHAR(5),
    "local" VARCHAR(150),
    "observacao" VARCHAR(300),
    "ativo" BOOLEAN NOT NULL DEFAULT true,
    "criado_em" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "atualizado_em" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "horarios_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "artigos_categoria_idx" ON "artigos"("categoria");

-- CreateIndex
CREATE INDEX "horarios_ativo_dia_semana_hora_inicio_idx" ON "horarios"("ativo", "dia_semana", "hora_inicio");
