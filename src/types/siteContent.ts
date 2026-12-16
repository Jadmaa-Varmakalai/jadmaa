export interface SiteNavItem {
  id: string;
  label: string;
  href: string;
}

export interface SiteLinkItem {
  label: string;
  href: string;
}

export interface SiteCardItem {
  id: string;
  title: string;
  items: string[];
}

export interface SiteBranchItem {
  id: string;
  city: string;
  name: string;
  address: string;
  phone: string;
  mapEmbedUrl: string;
}

export interface SiteTraditionItem {
  title: string;
  description: string;
}

export interface SiteContent {
  header: {
    brandPrimary: string;
    brandAccent: string;
    mobileDrawerTitle: string;
    logoUrl: string;
    navItems: SiteNavItem[];
    loginButtonLabel: string;
    supportLinkLabel: string;
  };
  footer: {
    brandPrimary: string;
    brandAccent: string;
    branchesHeading: string;
    contactHeading: string;
    companyHeading: string;
    legalHeading: string;
    phonePrimary: string;
    phoneSecondary: string;
    email: string;
    social: {
      instagram: string;
      facebook: string;
      youtube: string;
      whatsappChannel: string;
    };
    companyLinks: SiteLinkItem[];
    legalLinks: SiteLinkItem[];
    copyrightText: string;
  };
  home: {
    hero: {
      eyebrow: string;
      title: string;
      subtitle: string;
      primaryCtaLabel: string;
      primaryCtaHref: string;
      secondaryCtaLabel: string;
      secondaryCtaHref: string;
    };
    stats: {
      traditionValue: string;
      traditionLabel: string;
      branchesValue: string;
      branchesLabel: string;
      coursesFallbackValue: string;
      coursesLabel: string;
      experienceValue: string;
      experienceLabel: string;
    };
    about: {
      title: string;
      paragraph1: string;
      paragraph2: string;
      ctaLabel: string;
    };
    training: {
      title: string;
      subtitle: string;
      description: string;
      highlights: string[];
      cards: SiteCardItem[];
    };
    courses: {
      title: string;
      subtitle: string;
      viewAllLabel: string;
    };
    wellness: {
      title: string;
      description: string;
      cards: SiteCardItem[];
      ctaLabel: string;
      ctaHref: string;
      disclaimer: string;
    };
    whyChoose: {
      title: string;
      description: string;
      ctaLabel: string;
      boxTitle: string;
      points: string[];
    };
    branches: {
      eyebrow: string;
      title: string;
      subtitle: string;
    };
    testimonials: {
      eyebrow: string;
      title: string;
    };
  };
  about: {
    eyebrow: string;
    title: string;
    tagline: string;
    introParagraphs: string[];
    founder: {
      heading: string;
      photoCaption: string;
      roleLabel: string;
      name: string;
      bio: string;
    };
    whyChooseHeading: string;
    whyChooseItems: string[];
    visionTitle: string;
    visionText: string;
    missionTitle: string;
    missionText: string;
    holisticTitle: string;
    holisticText: string;
    curriculumTitle: string;
    curriculumIntro: string;
    curriculumLevels: string[];
    curriculumOutro: string;
    sacredScience: {
      eyebrow: string;
      quote: string;
      description: string;
      expressionsLabel: string;
      expressionsList: string;
    };
    lineage: {
      eyebrow: string;
      description: string;
      quote: string;
      motto: string;
    };
    traditions: SiteTraditionItem[];
    ctaText: string;
    ctaButtonLabel: string;
  };
  courses: {
    eyebrow: string;
    title: string;
    subtitle: string;
    onlineSectionEyebrow: string;
    onlineSectionTitle: string;
    onlineSectionDescription: string;
    branchSectionEyebrow: string;
    branchSectionTitle: string;
    branchSectionDescription: string;
    emptyTitle: string;
    emptyDescription: string;
  };
  shop: {
    eyebrow: string;
    titlePrefix: string;
    titleHighlight: string;
    subtitle: string;
  };
  blog: {
    eyebrow: string;
    title: string;
    subtitle: string;
    emptyTitle: string;
    emptyDescription: string;
  };
  contact: {
    eyebrow: string;
    title: string;
    subtitle: string;
    phoneCardTitle: string;
    phonePrimary: string;
    phoneSecondary: string;
    emailCardTitle: string;
    email: string;
    connectCardTitle: string;
    connectCardDescription: string;
    whatsappChannelLabel: string;
    whatsappChannelUrl: string;
    whatsappDirectNumber: string;
    formTitle: string;
    formSubtitle: string;
    submitButtonLabel: string;
    branchesHeading: string;
    branches: SiteBranchItem[];
  };
  legal: {
    badgeLabel: string;
    lastUpdatedText: string;
    privacyTitle: string;
    privacyDescription: string;
    termsTitle: string;
    termsDescription: string;
    refundTitle: string;
    refundDescription: string;
  };
}

export type SiteContentSectionKey = keyof SiteContent;

export function sanitizeSafeUrl(url: unknown, fallback: string): string {
  if (typeof url !== 'string') return fallback;
  const trimmed = url.trim();
  if (!trimmed) return fallback;
  if (trimmed.startsWith('/') || trimmed.startsWith('#')) {
    // Reject protocol-relative URLs like //evil.com
    if (trimmed.startsWith('//')) return fallback;
    return trimmed;
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return trimmed;
    }
  } catch {
    return fallback;
  }
  return fallback;
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/**
 * Deeply merges untrusted or partial overrides into the canonical defaults.
 * Arrays are replaced when valid arrays are supplied; primitive types must match defaults.
 */
export function mergeSiteContent<T>(defaults: T, overrides: unknown): T {
  if (overrides === undefined || overrides === null) {
    return structuredCloneSafe(defaults);
  }

  if (Array.isArray(defaults)) {
    if (!Array.isArray(overrides)) {
      return structuredCloneSafe(defaults);
    }
    const sample = defaults[0];
    if (sample === undefined) {
      return structuredCloneSafe(overrides as unknown as T);
    }
    if (typeof sample === 'string') {
      const cleaned = overrides
        .filter((item): item is string => typeof item === 'string')
        .map((s) => s.slice(0, 1000));
      return (cleaned.length > 0 ? cleaned : structuredCloneSafe(defaults)) as unknown as T;
    }
    if (isPlainObject(sample)) {
      const cleaned = overrides
        .filter((item): item is Record<string, unknown> => isPlainObject(item))
        .map((item) => mergeSiteContent(sample, item));
      return (cleaned.length > 0 ? cleaned : structuredCloneSafe(defaults)) as unknown as T;
    }
    return structuredCloneSafe(defaults);
  }

  if (isPlainObject(defaults)) {
    if (!isPlainObject(overrides)) {
      return structuredCloneSafe(defaults);
    }
    const result: Record<string, unknown> = {};
    for (const key of Object.keys(defaults)) {
      result[key] = mergeSiteContent(
        (defaults as Record<string, unknown>)[key],
        overrides[key]
      );
    }
    return result as T;
  }

  if (typeof defaults === 'string') {
    if (typeof overrides === 'string') {
      return overrides.slice(0, 5000) as unknown as T;
    }
    return defaults;
  }

  if (typeof defaults === 'number') {
    if (typeof overrides === 'number' && Number.isFinite(overrides)) {
      return overrides as unknown as T;
    }
    return defaults;
  }

  if (typeof defaults === 'boolean') {
    if (typeof overrides === 'boolean') {
      return overrides as unknown as T;
    }
    return defaults;
  }

  return defaults;
}

export function structuredCloneSafe<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

export function sanitizeSiteContentUrls(content: SiteContent, defaults: SiteContent): SiteContent {
  const next = structuredCloneSafe(content);
  next.header.logoUrl = sanitizeSafeUrl(next.header.logoUrl, defaults.header.logoUrl);
  next.header.navItems = next.header.navItems.map((item, idx) => ({
    ...item,
    href: sanitizeSafeUrl(item.href, defaults.header.navItems[idx]?.href || '/'),
  }));
  next.footer.social.instagram = sanitizeSafeUrl(next.footer.social.instagram, defaults.footer.social.instagram);
  next.footer.social.facebook = sanitizeSafeUrl(next.footer.social.facebook, defaults.footer.social.facebook);
  next.footer.social.youtube = sanitizeSafeUrl(next.footer.social.youtube, defaults.footer.social.youtube);
  next.footer.social.whatsappChannel = sanitizeSafeUrl(next.footer.social.whatsappChannel, defaults.footer.social.whatsappChannel);
  next.footer.companyLinks = next.footer.companyLinks.map((item, idx) => ({
    ...item,
    href: sanitizeSafeUrl(item.href, defaults.footer.companyLinks[idx]?.href || '/'),
  }));
  next.footer.legalLinks = next.footer.legalLinks.map((item, idx) => ({
    ...item,
    href: sanitizeSafeUrl(item.href, defaults.footer.legalLinks[idx]?.href || '/'),
  }));
  next.home.hero.primaryCtaHref = sanitizeSafeUrl(next.home.hero.primaryCtaHref, defaults.home.hero.primaryCtaHref);
  next.home.hero.secondaryCtaHref = sanitizeSafeUrl(next.home.hero.secondaryCtaHref, defaults.home.hero.secondaryCtaHref);
  next.home.wellness.ctaHref = sanitizeSafeUrl(next.home.wellness.ctaHref, defaults.home.wellness.ctaHref);
  next.contact.whatsappChannelUrl = sanitizeSafeUrl(next.contact.whatsappChannelUrl, defaults.contact.whatsappChannelUrl);
  next.contact.branches = next.contact.branches.map((branch, idx) => ({
    ...branch,
    mapEmbedUrl: sanitizeSafeUrl(
      branch.mapEmbedUrl,
      defaults.contact.branches[idx]?.mapEmbedUrl || defaults.contact.branches[0].mapEmbedUrl
    ),
  }));
  return next;
}
