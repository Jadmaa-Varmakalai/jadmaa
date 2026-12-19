export interface WorkshopContentSection {
  id: string;
  type: 'topics' | 'guidelines' | 'batches' | 'faq' | 'text';
  title: string;
  body?: string;
  topics?: string[];
  questions?: Array<{ question: string; answer: string }>;
}

// Optional Tamil/Tanglish text for existing slots only. The primary section list,
// price, capacity, dates and actual batch assignment stay shared.
export interface WorkshopTamilCopy {
  heroDescription?: string;
  intro?: string;
  venue?: string;
  copy?: Partial<Record<WorkshopCopyKey, string>>;
  batchTimes?: [string, string, string];
  sections?: Record<string, Partial<Pick<WorkshopContentSection, 'title' | 'body' | 'topics' | 'questions'>>>;
}
export interface WorkshopContent {
  tamil?: WorkshopTamilCopy;
  intro?: string;
  venue?: string;
  sections?: WorkshopContentSection[];
  batchTimes?: [string, string, string];
  copy?: Partial<Record<WorkshopCopyKey, string>>;
}

export const WORKSHOP_COPY_FIELDS = [
  { key: 'posterBrand', label: 'Poster brand line', maxLength: 32, fallback: 'JADMAA' },
  { key: 'posterKicker', label: 'Poster top line', maxLength: 42, fallback: '3 Hours Special' },
  { key: 'posterTitle', label: 'Poster main word', maxLength: 18, fallback: 'VARMAKALAI' },
  { key: 'posterSubtitle', label: 'Poster second line', maxLength: 18, fallback: 'WORKSHOP' },
  { key: 'descriptionLabel', label: 'Label above the hero description', maxLength: 64, fallback: 'Traditional Tamil martial arts' },
  { key: 'mobileDescription', label: 'Mobile hero description override (optional)', maxLength: 160, fallback: '' },
  { key: 'registerButton', label: 'Registration button label', maxLength: 36, fallback: 'Register Now' },
  { key: 'detailsButton', label: 'Details button label', maxLength: 36, fallback: 'View Details' },
  { key: 'trainerLabel', label: 'Trainer heading label', maxLength: 32, fallback: 'Lead Trainer' },
  { key: 'trainerName', label: 'Trainer name', maxLength: 70, fallback: 'Varma Aasan Bojagarajan' },
  { key: 'trainerBio', label: 'Trainer description', maxLength: 240, fallback: 'Founder, JADMAA Varmakalai · 15+ years of Varmakalai training experience.' },
  { key: 'registrationTitle', label: 'Registration section title', maxLength: 80, fallback: 'Workshop Registration' },
  { key: 'registrationNote', label: 'Additional registration note', maxLength: 600, fallback: '' },
  { key: 'footerTagline', label: 'Workshop footer tagline', maxLength: 120, fallback: 'JADMAA Varmakalai — Ancient Power, Modern Training.' },
] as const;

export type WorkshopCopyKey = typeof WORKSHOP_COPY_FIELDS[number]['key'];
