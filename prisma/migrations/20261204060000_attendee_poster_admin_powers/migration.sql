-- Phase A / B / C Migration: Attendee path, Poster submissions, Admin roles & Audit log
-- Zero data loss forward-only migration with safe enum/column creation and backfill.

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'UserRole') THEN
    CREATE TYPE "UserRole" AS ENUM ('USER', 'ADMIN', 'SUPER_ADMIN');
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'RegistrationType') THEN
    CREATE TYPE "RegistrationType" AS ENUM ('UNDECIDED', 'PRESENTER', 'ATTENDEE');
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'PosterStatus') THEN
    CREATE TYPE "PosterStatus" AS ENUM ('SUBMITTED', 'ACCEPTED', 'CHANGES_REQUESTED');
  END IF;
END $$;

-- Convert User.role from TEXT to UserRole (existing seeded ADMIN becomes SUPER_ADMIN)
DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_name = 'User'
      AND column_name = 'role'
      AND udt_name <> 'UserRole'
  ) THEN
    ALTER TABLE "User" ALTER COLUMN "role" DROP DEFAULT;
    ALTER TABLE "User"
      ALTER COLUMN "role" TYPE "UserRole"
      USING (
        CASE
          WHEN "role" IN ('ADMIN', 'SUPER_ADMIN') THEN 'SUPER_ADMIN'::"UserRole"
          ELSE 'USER'::"UserRole"
        END
      );
    ALTER TABLE "User" ALTER COLUMN "role" SET DEFAULT 'USER'::"UserRole";
  END IF;
END $$;

-- Add User fields for Attendee path, Credential safety, Soft Delete, and Optimistic Concurrency
ALTER TABLE "User"
  ADD COLUMN IF NOT EXISTS "registrationType" "RegistrationType" NOT NULL DEFAULT 'UNDECIDED'::"RegistrationType",
  ADD COLUMN IF NOT EXISTS "isActive" BOOLEAN NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS "mustChangePassword" BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS "sessionsValidAfter" TIMESTAMP(3),
  ADD COLUMN IF NOT EXISTS "deletedAt" TIMESTAMP(3),
  ADD COLUMN IF NOT EXISTS "version" INTEGER NOT NULL DEFAULT 1;

-- Backfill: any user with an existing Abstract becomes PRESENTER; everyone else stays UNDECIDED
UPDATE "User" u
SET "registrationType" = 'PRESENTER'::"RegistrationType"
WHERE u."registrationType" = 'UNDECIDED'::"RegistrationType"
  AND EXISTS (SELECT 1 FROM "Abstract" a WHERE a."userId" = u."id");

CREATE INDEX IF NOT EXISTS "User_registrationType_idx" ON "User"("registrationType");
CREATE INDEX IF NOT EXISTS "User_isActive_idx" ON "User"("isActive");
CREATE INDEX IF NOT EXISTS "User_deletedAt_idx" ON "User"("deletedAt");

-- Add soft-delete & version to Abstract and version to Payment
ALTER TABLE "Abstract"
  ADD COLUMN IF NOT EXISTS "deletedAt" TIMESTAMP(3),
  ADD COLUMN IF NOT EXISTS "version" INTEGER NOT NULL DEFAULT 1;

ALTER TABLE "Payment"
  ADD COLUMN IF NOT EXISTS "version" INTEGER NOT NULL DEFAULT 1;

-- Extend SiteSettings with Attendee registration deadline, Poster settings, Banner, Contact & Concurrency
ALTER TABLE "SiteSettings"
  ADD COLUMN IF NOT EXISTS "registrationDeadline" TIMESTAMP(3),
  ADD COLUMN IF NOT EXISTS "posterSubmissionOpen" BOOLEAN NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS "posterDeadline" TIMESTAMP(3),
  ADD COLUMN IF NOT EXISTS "posterMaxSlides" INTEGER NOT NULL DEFAULT 1,
  ADD COLUMN IF NOT EXISTS "posterMaxSizeMb" INTEGER NOT NULL DEFAULT 25,
  ADD COLUMN IF NOT EXISTS "announcementBanner" TEXT,
  ADD COLUMN IF NOT EXISTS "contactDetails" TEXT,
  ADD COLUMN IF NOT EXISTS "version" INTEGER NOT NULL DEFAULT 1;

-- Create Poster table
CREATE TABLE IF NOT EXISTS "Poster" (
  "id" TEXT NOT NULL,
  "registrationId" TEXT NOT NULL,
  "storageKey" TEXT NOT NULL,
  "originalName" TEXT NOT NULL,
  "size" INTEGER NOT NULL,
  "mimeType" TEXT NOT NULL DEFAULT 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  "status" "PosterStatus" NOT NULL DEFAULT 'SUBMITTED'::"PosterStatus",
  "adminRemark" TEXT,
  "version" INTEGER NOT NULL DEFAULT 1,
  "isCurrent" BOOLEAN NOT NULL DEFAULT true,
  "reviewedBy" TEXT,
  "reviewedAt" TIMESTAMP(3),
  "uploadedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "Poster_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "Poster_storageKey_key" ON "Poster"("storageKey");
CREATE INDEX IF NOT EXISTS "Poster_registrationId_isCurrent_idx" ON "Poster"("registrationId", "isCurrent");
CREATE INDEX IF NOT EXISTS "Poster_registrationId_version_idx" ON "Poster"("registrationId", "version");
CREATE INDEX IF NOT EXISTS "Poster_status_idx" ON "Poster"("status");

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.table_constraints
    WHERE constraint_name = 'Poster_registrationId_fkey'
  ) THEN
    ALTER TABLE "Poster"
      ADD CONSTRAINT "Poster_registrationId_fkey"
      FOREIGN KEY ("registrationId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
END $$;

-- Create AuditLog table (read-only audit trail for admin actions & sensitive reads)
CREATE TABLE IF NOT EXISTS "AuditLog" (
  "id" TEXT NOT NULL,
  "actorId" TEXT,
  "actorRole" TEXT NOT NULL,
  "action" TEXT NOT NULL,
  "targetType" TEXT NOT NULL,
  "targetId" TEXT,
  "before" JSONB,
  "after" JSONB,
  "ip" TEXT,
  "userAgent" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "AuditLog_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "AuditLog_actorId_idx" ON "AuditLog"("actorId");
CREATE INDEX IF NOT EXISTS "AuditLog_action_idx" ON "AuditLog"("action");
CREATE INDEX IF NOT EXISTS "AuditLog_targetType_targetId_idx" ON "AuditLog"("targetType", "targetId");
CREATE INDEX IF NOT EXISTS "AuditLog_createdAt_idx" ON "AuditLog"("createdAt");

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.table_constraints
    WHERE constraint_name = 'AuditLog_actorId_fkey'
  ) THEN
    ALTER TABLE "AuditLog"
      ADD CONSTRAINT "AuditLog_actorId_fkey"
      FOREIGN KEY ("actorId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
  END IF;
END $$;
