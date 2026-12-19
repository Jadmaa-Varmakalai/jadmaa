export const WORKSHOP_TIME_ZONE = 'Asia/Kolkata';
export const WORKSHOP_BATCHES = [
  { batch: 'Batch 01', firstSeat: 1, lastSeat: 35, time: '7:00 AM – 10:00 AM' },
  { batch: 'Batch 02', firstSeat: 36, lastSeat: 70, time: '10:30 AM – 1:30 PM' },
  { batch: 'Batch 03', firstSeat: 71, lastSeat: 100, time: '3:00 PM – 6:00 PM' },
] as const;

export const WORKSHOP_CAPACITY = WORKSHOP_BATCHES[WORKSHOP_BATCHES.length - 1].lastSeat;
export const formatWorkshopSeat = (seat: number) => String(seat).padStart(3, '0');

// Pass a position assigned by the verified-payment transaction, never client input.
export function getWorkshopBatchForSeat(seat: number, configuredTimes?: readonly [string, string, string]) {
  if (!Number.isSafeInteger(seat)) return null;
  const index = WORKSHOP_BATCHES.findIndex(({ firstSeat, lastSeat }) => seat >= firstSeat && seat <= lastSeat);
  if (index < 0) return null;
  const batch = WORKSHOP_BATCHES[index];
  return { ...batch, time: configuredTimes?.[index] ?? batch.time, seat, timeZone: WORKSHOP_TIME_ZONE };
}
