const calendar = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit' });
const label = new Intl.DateTimeFormat('en-IN', { timeZone: 'UTC', year: 'numeric', month: 'short', day: 'numeric' });

export function parseCampaignEventDate(value: unknown): Date | null {
  if (typeof value !== 'string' || !/^\d{4}-\d\d-\d\d$/.test(value)) return null;
  const date = new Date(value + 'T00:00:00.000Z');
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value ? date : null;
}

export const toCampaignEventDate = (date: Date | null | undefined) => date?.toISOString().slice(0, 10) ?? null;

export function formatCampaignEventDate(value?: string | null): string | null {
  const date = parseCampaignEventDate(value);
  return date ? label.format(date) : null;
}

// A booking is active for the entire event day in India, not just until midnight UTC.
export function isCampaignEventPast(value?: string | null, now = new Date()): boolean {
  const date = parseCampaignEventDate(value);
  if (!date) return false;
  const parts = Object.fromEntries(calendar.formatToParts(now).map(part => [part.type, part.value]));
  return value! < `${parts.year}-${parts.month}-${parts.day}`;
}
