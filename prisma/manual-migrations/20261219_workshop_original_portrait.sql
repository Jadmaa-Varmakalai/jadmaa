-- Update the saved artwork of the original workshop only. Do not remove
-- files from upload storage; other records may still reference them.
BEGIN;
SET LOCAL lock_timeout = '5s';
SET LOCAL statement_timeout = '15s';

DO $$
DECLARE
  portrait CONSTANT text := '/images/campaigns/workshop-instructor.webp';
  workshop_id text;
BEGIN
  SELECT "id" INTO STRICT workshop_id
  FROM "CourseOffer"
  WHERE "slug" = 'workshop' AND "category" = 'WORKSHOP'
  FOR UPDATE;

  UPDATE "CourseOffer"
  SET "bannerImageUrl" = portrait,
      "popupImageUrl" = portrait,
      "mobileImageUrl" = portrait
  WHERE "id" = workshop_id
    AND ("bannerImageUrl", "popupImageUrl", "mobileImageUrl")
        IS DISTINCT FROM (portrait, portrait, portrait);

  IF NOT EXISTS (
    SELECT 1 FROM "CourseOffer"
    WHERE "id" = workshop_id
      AND "bannerImageUrl" = portrait
      AND "popupImageUrl" = portrait
      AND "mobileImageUrl" = portrait
  ) THEN
    RAISE EXCEPTION 'Workshop portrait verification failed';
  END IF;
END $$;

COMMIT;
