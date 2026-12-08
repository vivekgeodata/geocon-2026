-- Add nullable focalTheme column on Abstract so existing submissions remain NULL (displayed as "nil")
ALTER TABLE "Abstract"
  ADD COLUMN IF NOT EXISTS "focalTheme" TEXT;
