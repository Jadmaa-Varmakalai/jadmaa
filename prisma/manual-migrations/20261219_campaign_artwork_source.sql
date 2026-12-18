-- Persist a separate original image used by Campaign Offers' variant editor.
-- Existing campaign variants intentionally remain untouched.
BEGIN;
SET LOCAL lock_timeout = '5s';
SET LOCAL statement_timeout = '15s';

ALTER TABLE "CourseOffer"
  ADD COLUMN IF NOT EXISTS "artworkSourceUrl" TEXT;

COMMIT;
