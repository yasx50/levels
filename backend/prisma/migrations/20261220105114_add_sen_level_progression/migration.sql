-- Additive SEN level progression fields. Existing users remain at Level 14 unless
-- explicitly backfilled by the application bootstrap.
CREATE TYPE "LevelReviewStatus" AS ENUM ('NOT_REQUIRED', 'PENDING', 'APPROVED', 'REJECTED');
CREATE TYPE "UserAccountStatus" AS ENUM ('ACTIVE', 'SUSPENDED');

ALTER TABLE "User"
  ALTER COLUMN "levelNumber" SET DEFAULT 12,
  ADD COLUMN "accountStatus" "UserAccountStatus" NOT NULL DEFAULT 'ACTIVE',
  ADD COLUMN "lastLevelUpAt" TIMESTAMP(3),
  ADD COLUMN "levelReviewStatus" "LevelReviewStatus" NOT NULL DEFAULT 'NOT_REQUIRED',
  ADD COLUMN "manualTrustApprovedAt" TIMESTAMP(3),
  ADD COLUMN "manualTrustReviewedById" TEXT;

ALTER TABLE "LevelHistory"
  ADD COLUMN "previousLevelNumber" INTEGER,
  ADD COLUMN "reason" TEXT;

UPDATE "User" SET "levelNumber" = 12 WHERE "levelNumber" = 14;
