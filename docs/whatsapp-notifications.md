# WhatsApp Business notifications (local groundwork)

No WhatsApp adapter/vendor, credentials, production setting, send hooks or live
messages are installed. Email remains primary. The standalone notifier is
disabled unless the integrator passes the exact string `"true"` and configures
a matching provider and mapped approved template. The service does not read
environment variables by itself. Do not use marketing templates as a fallback.

| Event | Intended recipient | Template category | Future source |
| --- | --- | --- | --- |
| `admin.contact-enquiry` | Consenting admin number | Utility | Successfully persisted public enquiry |
| `admin.account-registration` | Consenting admin number | Utility | Successfully persisted account signup |
| `customer.product-purchase` | Consenting customer | Utility | Confirmed product purchase |
| `customer.course-purchase` | Consenting customer | Utility | Verified paid course purchase |
| `customer.campaign-payment` | Consenting customer | Utility | Verified campaign payment and confirmed registration |
| `customer.authentication-otp` | User requesting WhatsApp verification | Authentication | Future explicit WhatsApp choice only; leave current email OTP as-is |
| `customer.promotion` | Explicit marketing opt-in only | Marketing | Future approved promo workflow with suppression check immediately before sending |

## Before enabling anything

- Ask the agency for provider identity, official API documentation, sandbox/test
  sender, the sender account/number identifiers, approved template IDs with locale
  and field mappings, and delivery event/webhook verification details. Keep API
  secrets in server-side secret storage, not in code or chat.
- Implement and test an adapter, including provider timeouts, safe retry semantics,
  error redaction and mapping of named variables. Confirm approved categories and
  template field requirements with that provider. Prefer a durable, deduplicated
  dispatcher keyed by event and recipient; persist provider acceptance separately
  from actual delivery, and never duplicate notifications on payment callback
  retries. Do not store OTP bodies in job records.
- Save purpose-specific, auditable opt-in and opt-out state (and channel consent
  for transactional messages). Honor suppression by recipient even after an
  old opt-in. Keep promo opt-in separate, never derive it from purchase or signup,
  and recheck it at send time. Bind the recipient number to the consent record
  and define how inbound opt-outs update it.
- Wire only after approval and sandbox verification. Attempt WhatsApp secondarily
  without blocking email, password/account flow, or payment confirmation. Test the
  provider with authorized test numbers before any live rollout.
