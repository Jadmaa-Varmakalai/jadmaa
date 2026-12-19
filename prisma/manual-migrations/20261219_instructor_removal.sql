-- Keep course-owner history while distinguishing admin removal from self-withdrawal.
BEGIN;
SET LOCAL lock_timeout = '5s';
SET LOCAL statement_timeout = '20s';

ALTER TABLE "Instructor" ADD COLUMN IF NOT EXISTS "removedAt" TIMESTAMP(3);

-- Only backfill still-demoted profiles with an audit record at or after their
-- last update. Unproven legacy withdrawals stay eligible for admin review.
UPDATE "Instructor" AS i
SET "removedAt" = audit."removedAt"
FROM "User" AS u,
  (SELECT "entityId", MAX("createdAt") AS "removedAt"
   FROM "AuditLog"
   WHERE "entityType" = 'Instructor' AND "action" = 'REMOVE_INSTRUCTOR'
   GROUP BY "entityId") AS audit
WHERE u.id = i."userId"
  AND u.role = 'STUDENT' AND i."isActive" = false
  AND i."removedAt" IS NULL AND audit."entityId" = i.id
  AND audit."removedAt" >= i."updatedAt";

COMMIT;
