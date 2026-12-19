import type { WorkshopContentSection, WorkshopTamilCopy } from './workshopContentTypes';

export function workshopSectionCopy(
  base: WorkshopContentSection,
  fallback: WorkshopContentSection,
  copy?: NonNullable<WorkshopTamilCopy['sections']>[string],
): WorkshopContentSection {
  if (!copy) return fallback;
  const lines = (value?: string) => (value ?? '').split('\n').map(line => line.trim()).filter(Boolean);
  const localizedGuidelines = copy.body?.split('\n') ?? [];
  const fallbackGuidelines = lines(fallback.body);
  const body = base.type === 'guidelines'
    ? lines(base.body).map((line, i) => localizedGuidelines[i]?.trim() || fallbackGuidelines[i] || line).join('\n')
    : copy.body?.trim() || fallback.body;
  return {
    ...fallback,
    // Text only: an alternate-language edit cannot create or rearrange sections/items.
    title: copy.title?.trim() || fallback.title,
    ...((base.body !== undefined || base.type === 'batches') && { body }),
    ...(base.topics && { topics: base.topics.map((topic, i) => copy.topics?.[i]?.trim() || fallback.topics?.[i] || topic) }),
    ...(base.questions && { questions: base.questions.map((row, i) => ({
      question: copy.questions?.[i]?.question?.trim() || fallback.questions?.[i]?.question || row.question,
      answer: copy.questions?.[i]?.answer?.trim() || fallback.questions?.[i]?.answer || row.answer,
    })) }),
  };
}
