export const PRIMARY_ADMIN_MAILBOX = 'info@jadmaa.com';

type DeliveryResult = { success: boolean; reason?: string };
type AdminDeliveryOptions = {
  configuredRecipients: string;
  listActiveAdmins: () => Promise<string[]>;
  send: (recipient: string) => Promise<DeliveryResult>;
  onAccepted?: (elapsedMs: number) => void;
  onFailure?: (reason: string, elapsedMs: number) => void;
  onLookupFailure?: () => void;
};

/**
 * Start delivery to the primary and configured inboxes immediately, without
 * waiting for the database lookup. A provider acknowledgement is not inbox
 * delivery. Keep recipients separate and deduplicate addresses case-insensitively.
 */
export async function deliverAdminNotification(options: AdminDeliveryOptions): Promise<DeliveryResult> {
  const attempts = new Map<string, Promise<DeliveryResult>>();
  const start = Date.now();
  function schedule(raw: string) {
    const recipient = raw.trim().toLowerCase();
    if (!recipient || attempts.has(recipient)) return;
    const task = (async () => {
      let result: DeliveryResult;
      try {
        result = await options.send(recipient);
      } catch {
        result = { success: false, reason: 'Transport threw an error' };
      }
      if (result.success) options.onAccepted?.(Date.now() - start);
      else options.onFailure?.(result.reason || 'Provider did not accept email', Date.now() - start);
      return result;
    })();
    attempts.set(recipient, task);
  }

  schedule(PRIMARY_ADMIN_MAILBOX);
  options.configuredRecipients.split(',').forEach(schedule);
  try {
    (await options.listActiveAdmins()).forEach(schedule);
  } catch {
    options.onLookupFailure?.();
  }

  const results = await Promise.all(attempts.values());
  const failed = results.filter(result => !result.success).length;
  return failed
    ? { success: false, reason: `${failed} of ${results.length} admin email deliveries were not accepted by a provider` }
    : { success: true };
}
