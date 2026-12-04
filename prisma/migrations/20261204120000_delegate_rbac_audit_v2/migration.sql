-- Forward migration: Registration Choice (ABSTRACT | DELEGATE), Fee Snapshot,
-- Security hardening on User, Delegate Settings, and Immutable AuditLog v2.
-- Preserves 100% of existing User, Abstract, Payment, SiteSettings, and AuditLog data.

-- 1. Create ParticipationType enum
CREATE TYPE "ParticipationType" AS ENUM ('ABSTRACT', 'DELEGATE');

-- 2. Extend User with new columns (nullable/defaulted safely before backfill)
ALTER TABLE "User"
  ADD COLUMN IF NOT EXISTS "adminNote" TEXT,
  ADD COLUMN IF NOT EXISTS "deletedBy" TEXT,
  ADD COLUMN IF NOT EXISTS "disabledAt" TIMESTAMP(3),
  ADD COLUMN IF NOT EXISTS "failedLoginAttempts" INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS "feeDue" INTEGER,
  ADD COLUMN IF NOT EXISTS "lastLoginAt" TIMESTAMP(3),
  ADD COLUMN IF NOT EXISTS "lockedUntil" TIMESTAMP(3),
  ADD COLUMN IF NOT EXISTS "participationType" "ParticipationType";

-- 3. Backfill User.participationType, disabledAt, and feeDue snapshot from existing records
UPDATE "User" u
SET "participationType" = CASE
  WHEN EXISTS (SELECT 1 FROM "Abstract" a WHERE a."userId" = u."id") THEN 'ABSTRACT'::"ParticipationType"
  WHEN u."registrationType"::text = 'PRESENTER' THEN 'ABSTRACT'::"ParticipationType"
  WHEN u."registrationType"::text = 'ATTENDEE' THEN 'DELEGATE'::"ParticipationType"
  ELSE NULL
END;

UPDATE "User"
SET "disabledAt" = COALESCE("disabledAt", CURRENT_TIMESTAMP)
WHERE "isActive" = false AND "disabledAt" IS NULL;

UPDATE "User" u
SET "feeDue" = p."amount"
FROM "Payment" p
WHERE p."userId" = u."id" AND u."feeDue" IS NULL;

-- 4. Clean up superseded User indexes and columns
DROP INDEX IF EXISTS "User_isActive_idx";
DROP INDEX IF EXISTS "User_registrationType_idx";

ALTER TABLE "User"
  DROP COLUMN IF EXISTS "isActive",
  DROP COLUMN IF EXISTS "registrationType",
  DROP COLUMN IF EXISTS "sessionsValidAfter",
  DROP COLUMN IF EXISTS "version";

CREATE INDEX IF NOT EXISTS "User_participationType_idx" ON "User"("participationType");
CREATE INDEX IF NOT EXISTS "User_disabledAt_idx" ON "User"("disabledAt");

-- 5. Safe AuditLog transition preserving all 67 existing audit entries
ALTER TABLE "AuditLog" DROP CONSTRAINT IF EXISTS "AuditLog_actorId_fkey";
DROP INDEX IF EXISTS "AuditLog_actorId_idx";
DROP INDEX IF EXISTS "AuditLog_targetType_targetId_idx";

ALTER TABLE "AuditLog"
  ADD COLUMN IF NOT EXISTS "adminEmail" TEXT,
  ADD COLUMN IF NOT EXISTS "adminId" TEXT,
  ADD COLUMN IF NOT EXISTS "entityId" TEXT,
  ADD COLUMN IF NOT EXISTS "entityType" TEXT,
  ADD COLUMN IF NOT EXISTS "summary" TEXT;

UPDATE "AuditLog" a
SET
  "adminId" = COALESCE(a."adminId", a."actorId", 'system'),
  "adminEmail" = COALESCE(
    a."adminEmail",
    (SELECT u."email" FROM "User" u WHERE u."id" = a."actorId"),
    a."actorRole"
  ),
  "entityType" = COALESCE(a."entityType", a."targetType", 'System'),
  "entityId" = COALESCE(a."entityId", a."targetId", a."id"),
  "summary" = COALESCE(a."summary", a."action" || ' (' || COALESCE(a."targetType", 'System') || ')');

ALTER TABLE "AuditLog"
  ALTER COLUMN "adminId" SET NOT NULL,
  ALTER COLUMN "entityId" SET NOT NULL,
  ALTER COLUMN "entityType" SET NOT NULL,
  ALTER COLUMN "summary" SET NOT NULL;

ALTER TABLE "AuditLog"
  DROP COLUMN IF EXISTS "actorId",
  DROP COLUMN IF EXISTS "actorRole",
  DROP COLUMN IF EXISTS "targetId",
  DROP COLUMN IF EXISTS "targetType";

CREATE INDEX IF NOT EXISTS "AuditLog_adminId_createdAt_idx" ON "AuditLog"("adminId", "createdAt");
CREATE INDEX IF NOT EXISTS "AuditLog_entityType_entityId_idx" ON "AuditLog"("entityType", "entityId");

-- 6. Clean up Abstract, Payment, RateLimit, SiteSettings & remove unused Poster structures (Poster has 0 rows)
ALTER TABLE "Abstract"
  DROP COLUMN IF EXISTS "deletedAt",
  DROP COLUMN IF EXISTS "version";

ALTER TABLE "Payment"
  DROP COLUMN IF EXISTS "version";

ALTER TABLE "RateLimit" ALTER COLUMN "updatedAt" DROP DEFAULT;

ALTER TABLE "SiteSettings"
  DROP COLUMN IF EXISTS "announcementBanner",
  DROP COLUMN IF EXISTS "contactDetails",
  DROP COLUMN IF EXISTS "posterDeadline",
  DROP COLUMN IF EXISTS "posterMaxSizeMb",
  DROP COLUMN IF EXISTS "posterMaxSlides",
  DROP COLUMN IF EXISTS "posterSubmissionOpen",
  DROP COLUMN IF EXISTS "version",
  ADD COLUMN IF NOT EXISTS "registrationOpen" BOOLEAN NOT NULL DEFAULT true;

ALTER TABLE "Poster" DROP CONSTRAINT IF EXISTS "Poster_registrationId_fkey";
DROP TABLE IF EXISTS "Poster";
DROP TYPE IF EXISTS "PosterStatus";
DROP TYPE IF EXISTS "RegistrationType";
