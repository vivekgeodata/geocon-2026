-- Add OtpPurpose enum safely while preserving existing token purposes
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'OtpPurpose') THEN
    CREATE TYPE "OtpPurpose" AS ENUM ('SIGNUP_VERIFY', 'PASSWORD_RESET');
  END IF;
END $$;

-- Convert OtpToken.purpose column from text to OtpPurpose enum if not already converted
DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_name = 'OtpToken'
      AND column_name = 'purpose'
      AND udt_name <> 'OtpPurpose'
  ) THEN
    ALTER TABLE "OtpToken"
      ALTER COLUMN "purpose" TYPE "OtpPurpose"
      USING (
        CASE
          WHEN "purpose" IN ('RESET_PASSWORD', 'PASSWORD_RESET') THEN 'PASSWORD_RESET'::"OtpPurpose"
          ELSE 'SIGNUP_VERIFY'::"OtpPurpose"
        END
      );
  END IF;
END $$;

-- Track tokenVersion on User so password resets revoke all active sessions everywhere
ALTER TABLE "User"
  ADD COLUMN IF NOT EXISTS "tokenVersion" INTEGER NOT NULL DEFAULT 0;

-- Track optional Secretariat corrections on Abstracts
ALTER TABLE "Abstract"
  ADD COLUMN IF NOT EXISTS "editedByAdminId" TEXT,
  ADD COLUMN IF NOT EXISTS "editedByAdminAt" TIMESTAMP(3);

-- Single-use 10-minute password reset tokens (Step 2 -> Step 3 jti binding)
CREATE TABLE IF NOT EXISTS "PasswordResetToken" (
  "id" TEXT NOT NULL,
  "jti" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "expiresAt" TIMESTAMP(3) NOT NULL,
  "usedAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "PasswordResetToken_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "PasswordResetToken_jti_key" ON "PasswordResetToken"("jti");
CREATE INDEX IF NOT EXISTS "PasswordResetToken_userId_expiresAt_idx" ON "PasswordResetToken"("userId", "expiresAt");

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM information_schema.table_constraints
    WHERE constraint_name = 'PasswordResetToken_userId_fkey'
  ) THEN
    ALTER TABLE "PasswordResetToken"
      ADD CONSTRAINT "PasswordResetToken_userId_fkey"
      FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
END $$;

-- Serverless-safe PostgreSQL rate limit buckets
CREATE TABLE IF NOT EXISTS "RateLimit" (
  "id" TEXT NOT NULL,
  "key" TEXT NOT NULL,
  "count" INTEGER NOT NULL DEFAULT 1,
  "resetAt" TIMESTAMP(3) NOT NULL,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "RateLimit_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "RateLimit_key_key" ON "RateLimit"("key");
CREATE INDEX IF NOT EXISTS "RateLimit_resetAt_idx" ON "RateLimit"("resetAt");
