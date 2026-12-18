const eventCategories = {
  'admin.contact-enquiry': 'utility',
  'admin.account-registration': 'utility',
  'customer.product-purchase': 'utility',
  'customer.course-purchase': 'utility',
  'customer.campaign-payment': 'utility',
  'customer.authentication-otp': 'authentication',
  'customer.promotion': 'marketing',
} as const;

export type WhatsAppEvent = keyof typeof eventCategories;
type Category = (typeof eventCategories)[WhatsAppEvent];

export type WhatsAppTemplate = Readonly<{
  category: Category;
  /** Provider-side approved template identifier and language. */
  id: string;
  language: string;
  status: 'approved' | 'pending' | 'rejected';
}>;

type TemplateValues = Readonly<Record<string, string>>;
type Recipient = { to: string; reference: string };

export type WhatsAppNotice = Recipient & (
  | {
      event: Exclude<WhatsAppEvent, 'customer.authentication-otp'>;
      values: TemplateValues;
    }
  | {
      event: 'customer.authentication-otp';
      otp: string;
      requestedViaWhatsApp: boolean;
    }
);

export interface WhatsAppProvider {
  readonly name: string;
  /** Adapter maps named fields to the provider schema; never accept raw free text. */
  sendTemplate(input: {
    to: string;
    template: WhatsAppTemplate;
    values: TemplateValues;
  }): Promise<{ accepted: boolean }>;
}

export type WhatsAppConsent = Readonly<{
  utilityOptIn: boolean;
  marketingOptIn: boolean;
  /** Opt-out is authoritative even when an older opt-in is still set. */
  optedOut: boolean;
}>;

type Config = {
  enabled?: string;
  providerName?: string;
  provider?: WhatsAppProvider;
  templates?: Readonly<Partial<Record<WhatsAppEvent, WhatsAppTemplate>>>;
  loadLatestConsent?: (recipient: Recipient) => Promise<WhatsAppConsent | null>;
};

type Outcome =
  | { status: 'accepted' }
  | {
      status: 'skipped';
      reason: 'disabled' | 'provider-unconfigured' | 'invalid-recipient' | 'template-unavailable' |
        'opted-out' | 'consent-required' | 'otp-request-required';
    }
  | { status: 'failed'; reason: 'consent-unavailable' | 'provider-rejected' | 'provider-error' };

export function createWhatsAppNotifier(config: Config = {}) {
  return async (notice: WhatsAppNotice): Promise<Outcome> => {
    if (config.enabled !== 'true') return { status: 'skipped', reason: 'disabled' };
    const providerName = config.providerName?.trim();
    const provider = config.provider;
    if (!providerName || !provider || provider.name !== providerName) {
      return { status: 'skipped', reason: 'provider-unconfigured' };
    }
    if (!/^\+[1-9]\d{1,14}$/.test(notice.to)) return { status: 'skipped', reason: 'invalid-recipient' };

    const category = eventCategories[notice.event];
    const template = config.templates?.[notice.event];
    if (!category || !template || template.category !== category || template.status !== 'approved' ||
        !template.id.trim() || !template.language.trim()) {
      return { status: 'skipped', reason: 'template-unavailable' };
    }

    let values: TemplateValues;
    if (notice.event === 'customer.authentication-otp') {
      if (!notice.requestedViaWhatsApp || !/^\d{6}$/.test(notice.otp)) {
        return { status: 'skipped', reason: 'otp-request-required' };
      }
      values = { otp: notice.otp };
    } else {
      let consent: WhatsAppConsent | null;
      try {
        consent = await config.loadLatestConsent?.({ reference: notice.reference, to: notice.to }) ?? null;
      } catch {
        return { status: 'failed', reason: 'consent-unavailable' };
      }
      if (consent?.optedOut) return { status: 'skipped', reason: 'opted-out' };
      if (!consent || (category === 'marketing' ? !consent.marketingOptIn : !consent.utilityOptIn)) {
        return { status: 'skipped', reason: 'consent-required' };
      }
      values = notice.values;
    }
    try {
      const result = await provider.sendTemplate({ to: notice.to, template, values });
      return result.accepted ? { status: 'accepted' } : { status: 'failed', reason: 'provider-rejected' };
    } catch {
      // Do not log payloads, phone numbers, OTPs or potentially sensitive errors.
      return { status: 'failed', reason: 'provider-error' };
    }
  };
}
