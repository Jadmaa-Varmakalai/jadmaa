-- Nullable and additive: untouched workshops keep their current page defaults.
BEGIN;
SET LOCAL lock_timeout = '5s';
SET LOCAL statement_timeout = '15s';
ALTER TABLE "CourseOffer" ADD COLUMN IF NOT EXISTS "workshopContent" JSONB;
COMMIT;
