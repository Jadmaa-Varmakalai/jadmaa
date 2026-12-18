# Paid campaign registration release checklist

This feature is disabled until explicitly enabled. Do not turn it on as part of a code-only preview.

- Back up the production database and verify existing captured and pending offer orders are reconciled. The schema change is additive; apply the reviewed `prisma/manual-migrations/20261218_campaign_registration.sql` once to the intended database before enabling checkout. The existing workflow's migration step is not a substitute for confirming this table exists.
- Test on a staging deployment with Razorpay test credentials and a controlled email destination. Enable `CAMPAIGN_HOSTED_CHECKOUT_ENABLED=true` only after the hosted-payment callback and signed `payment_link.paid`, `payment_link.expired`, and `payment_link.cancelled` events are tested. The callback is set to the canonical JADMAA website.
- Set the verified provider sender to `info@jadmaa.com`; leave `CAMPAIGN_CONFIRMATION_EMAIL_ENABLED` disabled until delivery has been tested and approved. Inspect failed or uncertain email deliveries before manually retrying.
- Paid INR campaigns take the server-configured offer price. Free enquiry campaigns do not enter checkout. The featured `workshop` campaign assigns batches after verified capture. Do not copy its batch schedule to unrelated campaigns.
- To show the original workshop portrait on production, update the workshop campaign's saved image to `/images/campaigns/workshop-instructor.webp` while preserving campaign status and all other settings. The local visual previews use this image; they don't change the live record.
- If rolled back, first freeze new registrations and let authorized operators reconcile outstanding Razorpay links and paid records. Do not drop the new table during application rollback.
- Set the optional **Event date (IST)** in Campaign Edit separately from the registration deadline. My Orders keeps confirmed bookings active through that date in Asia/Kolkata, then moves them to collapsed Past registrations without deleting receipts. A blank date remains unscheduled.
