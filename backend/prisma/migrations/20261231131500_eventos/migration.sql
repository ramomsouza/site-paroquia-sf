-- CreateTable
CREATE TABLE "eventos" (
    "id" UUID NOT NULL,
    "titulo" VARCHAR(200) NOT NULL,
    "slug" VARCHAR(220) NOT NULL,
    "descricao" TEXT NOT NULL,
    "inicio" TIMESTAMPTZ(6) NOT NULL,
    "fim" TIMESTAMPTZ(6),
    "local" VARCHAR(200),
    "imagem_capa" TEXT,
    "publicado" BOOLEAN NOT NULL DEFAULT false,
    "criado_em" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "atualizado_em" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "eventos_pkey" PRIMARY KEY ("id")
);

-- AlterTable
ALTER TABLE "artigos" ADD COLUMN "evento_id" UUID;

-- CreateIndex
CREATE UNIQUE INDEX "eventos_slug_key" ON "eventos"("slug");

-- CreateIndex
CREATE INDEX "eventos_slug_idx" ON "eventos"("slug");

-- CreateIndex
CREATE INDEX "eventos_publicado_inicio_idx" ON "eventos"("publicado", "inicio");

-- CreateIndex
CREATE INDEX "artigos_evento_id_idx" ON "artigos"("evento_id");

-- AddForeignKey
ALTER TABLE "artigos" ADD CONSTRAINT "artigos_evento_id_fkey" FOREIGN KEY ("evento_id") REFERENCES "eventos"("id") ON DELETE SET NULL ON UPDATE CASCADE;
