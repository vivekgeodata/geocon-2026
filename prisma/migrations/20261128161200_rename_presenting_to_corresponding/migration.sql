-- Rename Abstract.presentingEmail -> Abstract.correspondingEmail without data loss
ALTER TABLE "Abstract" RENAME COLUMN "presentingEmail" TO "correspondingEmail";

-- Rewrite every author object inside Abstract.authors JSON array: isPresenting -> isCorresponding
UPDATE "Abstract"
SET "authors" = COALESCE(
  (
    SELECT jsonb_agg(
      CASE
        WHEN elem ? 'isPresenting' THEN (elem - 'isPresenting') || jsonb_build_object('isCorresponding', elem->'isPresenting')
        ELSE elem
      END
    )
    FROM jsonb_array_elements("authors"::jsonb) AS elem
  ),
  '[]'::jsonb
)
WHERE jsonb_typeof("authors"::jsonb) = 'array'
  AND EXISTS (
    SELECT 1
    FROM jsonb_array_elements("authors"::jsonb) AS elem
    WHERE elem ? 'isPresenting'
  );
