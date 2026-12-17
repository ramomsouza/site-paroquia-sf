-- CreateTable
CREATE TABLE "padres" (
    "id" UUID NOT NULL,
    "nome" VARCHAR(150) NOT NULL,
    "periodo" VARCHAR(120) NOT NULL,
    "descricao" TEXT NOT NULL,
    "citacao" VARCHAR(300),
    "informacao_extra" VARCHAR(300),
    "foto" TEXT,
    "paroco_atual" BOOLEAN NOT NULL DEFAULT false,
    "ordem" INTEGER NOT NULL DEFAULT 0,
    "ativo" BOOLEAN NOT NULL DEFAULT true,
    "criado_em" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "atualizado_em" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "padres_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "igrejas" (
    "id" UUID NOT NULL,
    "nome" VARCHAR(180) NOT NULL,
    "slug" VARCHAR(180) NOT NULL,
    "resumo_card" VARCHAR(300) NOT NULL,
    "descricao" TEXT NOT NULL,
    "historia" TEXT,
    "horario_missa" VARCHAR(200),
    "endereco" VARCHAR(300),
    "distancia_santuario" VARCHAR(120),
    "mapa_embed_url" TEXT,
    "imagem_capa" TEXT,
    "galeria" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "oracao_final" VARCHAR(400),
    "eh_matriz" BOOLEAN NOT NULL DEFAULT false,
    "ordem" INTEGER NOT NULL DEFAULT 0,
    "ativo" BOOLEAN NOT NULL DEFAULT true,
    "criado_em" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "atualizado_em" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "igrejas_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "padres_ativo_paroco_atual_ordem_idx" ON "padres"("ativo", "paroco_atual", "ordem");

-- CreateIndex
CREATE UNIQUE INDEX "igrejas_slug_key" ON "igrejas"("slug");

-- CreateIndex
CREATE INDEX "igrejas_slug_idx" ON "igrejas"("slug");

-- CreateIndex
CREATE INDEX "igrejas_ativo_eh_matriz_ordem_idx" ON "igrejas"("ativo", "eh_matriz", "ordem");
