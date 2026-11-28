-- AlterTable: Add User.lockedAt for locking finalised registrations
ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "lockedAt" TIMESTAMP(3);

-- AlterTable: Add structured Abstract columns while preserving any legacy authors text safely
ALTER TABLE "Abstract"
  ADD COLUMN IF NOT EXISTS "affiliations" JSONB NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS "keywords" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  ADD COLUMN IF NOT EXISTS "legacyAuthorsText" TEXT;

UPDATE "Abstract"
SET "legacyAuthorsText" = "authors"
WHERE "authors" IS NOT NULL
  AND left(trim("authors"), 1) <> '['
  AND ("legacyAuthorsText" IS NULL OR "legacyAuthorsText" = '');

ALTER TABLE "Abstract"
  ALTER COLUMN "authors" TYPE JSONB
  USING CASE
    WHEN left(trim("authors"), 1) = '[' THEN "authors"::jsonb
    ELSE '[]'::jsonb
  END;
