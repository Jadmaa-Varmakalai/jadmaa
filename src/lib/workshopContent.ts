import { WORKSHOP_BATCHES } from './workshopBatches';

import { WORKSHOP_COPY_FIELDS, type WorkshopContent, type WorkshopCopyKey, type WorkshopContentSection as WorkshopSection } from './workshopContentTypes';
export { WORKSHOP_COPY_FIELDS };
export type { WorkshopContent, WorkshopSection };

const DEFAULT_INTRO =
  'Introductory session only (continued practice required for full mastery). Open to beginners, enthusiasts, children (with parent/guardian consent), youth, men & women, fitness seekers, and fellow practitioners.';

const GUIDELINES = [
  'Health & Safety: Avoid if you have had heart surgery, internal organ surgery, or a major operation. Declare any other surgeries or health issues in the form; management’s decision on participation is final.',
  'Attire & Items: Wear loose workout attire, bring a floor mat/cloth, personal gear if any, and a water bottle. No food or snacks are provided or allowed during training except water.',
  'Refund Policy: Fees are non-refundable once paid (transfers require prior management approval; admin cancellation or date change receives a WhatsApp update and rescheduling/resolution).',
];

export const DEFAULT_WORKSHOP_SECTIONS: WorkshopSection[] = [
  {
    id: 'topics',
    type: 'topics',
    title: 'Topics Covered in This Session',
    topics: [
      'Introduction to Varmakalai', 'Varma Basic Exercise', 'Basic Body Movements',
      'Self-Defence Techniques', 'Traditional Training Methods', 'Varma Lesson One',
      'Varma Point 3', 'Awareness & Discipline',
    ],
  },
  { id: 'guidelines', type: 'guidelines', title: 'Guidelines', body: GUIDELINES.join('\n') },
  { id: 'batches', type: 'batches', title: 'Workshop Batches' },
  {
    id: 'faq',
    type: 'faq',
    title: 'Frequently Asked Questions',
    questions: [
      { question: 'What is the workshop duration & fee?', answer: '3 hours in-person training. See the registration price above.' },
      { question: 'How many seats are available?', answer: 'Limited to 100 participants total across 3 batches. Closes once full.' },
      { question: 'Can I choose my batch?', answer: 'Batch number and timing are assigned in confirmed payment order.' },
      { question: 'Do I need prior martial arts experience?', answer: 'No. Beginners, youth, men & women, fitness seekers, and children (with parent/guardian consent) can join.' },
      { question: 'What should I bring & what are the food rules?', answer: 'Wear loose workout attire; bring a floor mat or cloth, personal gear if any, and a water bottle. Only water is allowed during training.' },
      { question: 'Who should avoid or declare medical conditions?', answer: 'Avoid if you have had heart surgery, internal organ surgery, or a major operation. Declare any other surgeries or health issues in the form; management’s decision is final.' },
    ],
  },
];

type ResolvedWorkshopContent = Omit<Required<WorkshopContent>, 'copy'> & { copy: Record<WorkshopCopyKey, string> };

export function resolveWorkshopContent(value?: WorkshopContent | null): ResolvedWorkshopContent {
  return {
    intro: value?.intro ?? DEFAULT_INTRO,
    venue: value?.venue ?? 'To be announced',
    copy: Object.fromEntries(WORKSHOP_COPY_FIELDS.map(({key, fallback}) => [
      key, value?.copy?.[key]?.trim() || fallback,
    ])) as Record<WorkshopCopyKey, string>,
    sections: (value?.sections ?? DEFAULT_WORKSHOP_SECTIONS).map(section => ({
      ...section,
      ...(section.topics && { topics: [...section.topics] }),
      ...(section.questions && { questions: section.questions.map(question => ({ ...question })) }),
    })),
    batchTimes: [
      value?.batchTimes?.[0] || WORKSHOP_BATCHES[0].time,
      value?.batchTimes?.[1] || WORKSHOP_BATCHES[1].time,
      value?.batchTimes?.[2] || WORKSHOP_BATCHES[2].time,
    ],
  };
}
