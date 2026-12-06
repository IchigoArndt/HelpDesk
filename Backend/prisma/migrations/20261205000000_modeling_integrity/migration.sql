-- 1. Post.updatedAt deixa de usar @updatedAt automático para não mudar em visualizações ou votos.
ALTER TABLE "Post" ALTER COLUMN "updatedAt" SET DEFAULT CURRENT_TIMESTAMP;

-- 2. Sessões passam a ter data de expiração.
ALTER TABLE "Session" ADD COLUMN "expiresAt" TIMESTAMP(3);
UPDATE "Session" SET "expiresAt" = "createdAt" + INTERVAL '30 days' WHERE "expiresAt" IS NULL;
ALTER TABLE "Session" ALTER COLUMN "expiresAt" SET NOT NULL;
CREATE INDEX "Session_expiresAt_idx" ON "Session"("expiresAt");

-- 3. Tag ganha slug normalizado (minúsculas) para evitar tags duplicadas por maiúsculas/minúsculas.
ALTER TABLE "Tag" ADD COLUMN "slug" TEXT;
UPDATE "Tag" SET "slug" = LOWER("name") WHERE "slug" IS NULL;
ALTER TABLE "Tag" ALTER COLUMN "slug" SET NOT NULL;
CREATE UNIQUE INDEX "Tag_slug_key" ON "Tag"("slug");
