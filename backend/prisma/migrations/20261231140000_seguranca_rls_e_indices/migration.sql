-- AlterTable: versionamento de JWT para revogar sessões ao trocar senha
ALTER TABLE "admins" ADD COLUMN "token_version" INTEGER NOT NULL DEFAULT 0;

-- DropIndex: índices redundantes em colunas já @unique
DROP INDEX IF EXISTS "artigos_slug_idx";
DROP INDEX IF EXISTS "igrejas_slug_idx";
DROP INDEX IF EXISTS "eventos_slug_idx";

-- CreateIndex: índice de cobertura na FK artigos.autor_id
CREATE INDEX "artigos_autor_id_idx" ON "artigos"("autor_id");

-- Defense-in-depth: ativar Row Level Security (RLS) em todas as tabelas public
ALTER TABLE "public"."_prisma_migrations" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "public"."admins" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "public"."artigos" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "public"."horarios" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "public"."padres" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "public"."igrejas" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "public"."eventos" ENABLE ROW LEVEL SECURITY;
