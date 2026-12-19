import { z } from 'zod';
import { WORKSHOP_COPY_FIELDS, type WorkshopContent } from '../../../src/lib/workshopContentTypes.js';

const html = /<\/?[a-z][^>]*>|<!--|<!doctype/i;
const controls = /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/;
const plain = (max: number, required = false, singleLine = false) => z.string().trim()
  .refine(value => value.length <= max && (!required || value.length > 0) &&
    !html.test(value) && !controls.test(value) && (!singleLine || !/[\r\n\t]/.test(value)),
  { message: `Enter plain text of ${required ? '1 to' : 'up to'} ${max} characters.` });

const section = z.object({
  id: z.string().regex(/^[a-z0-9_-]{1,64}$/i),
  type: z.enum(['topics', 'guidelines', 'batches', 'faq', 'text']),
  title: plain(120, true, true),
  body: plain(5000).optional(),
  topics: z.array(plain(240, true, true)).max(24).optional(),
  questions: z.array(z.object({
    question: plain(200, true, true),
    answer: plain(1200, true),
  }).strict()).max(16).optional(),
}).strict();

const displayCopy = z.object(Object.fromEntries(WORKSHOP_COPY_FIELDS.map(({key, maxLength}) => [
  key, plain(maxLength, false, maxLength <= 160).optional(),
]))).strict();

const tamilSectionCopy = z.object({
  title: plain(120, false, true).optional(),
  body: plain(5000).optional(),
  topics: z.array(plain(240, false, true)).max(24).optional(),
  questions: z.array(z.object({
    question: plain(200, false, true), answer: plain(1200),
  }).strict()).max(16).optional(),
}).strict();

const tamilCopy = z.object({
  heroDescription: plain(600).optional(),
  intro: plain(2000).optional(),
  venue: plain(160, false, true).optional(),
  copy: displayCopy.optional(),
  batchTimes: z.tuple([plain(80, false, true), plain(80, false, true), plain(80, false, true)]).optional(),
  sections: z.record(z.string().regex(/^[a-z0-9_-]{1,64}$/i), tamilSectionCopy)
    .refine(value => Object.keys(value).length <= 20).optional(),
}).strict();

export const workshopContentSchema = z.object({
  tamil: tamilCopy.optional(),
  intro: plain(2000).optional(),
  venue: plain(160, false, true).optional(),
  copy: displayCopy.optional(),
  sections: z.array(section).max(20).refine(
    sections => new Set(sections.map(item => item.id.toLowerCase())).size === sections.length,
    { message: 'Section IDs must be unique.' },
  ).optional(),
  batchTimes: z.tuple([plain(80, true, true), plain(80, true, true), plain(80, true, true)]).optional(),
}).strict().refine(value => JSON.stringify(value).length <= 80_000, {
  message: 'Workshop content is too long.',
});

export const isCanonicalWorkshopSlug = (slug: unknown): boolean => typeof slug === 'string' && slug.trim().toLowerCase() === 'workshop';

export function publicWorkshopContent(slug: unknown, value: unknown): WorkshopContent | null {
  if (!isCanonicalWorkshopSlug(slug) || value == null) return null;
  const parsed = workshopContentSchema.safeParse(value);
  return parsed.success ? parsed.data : null;
}
