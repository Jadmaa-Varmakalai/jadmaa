type ExternalProductFields = {
  productType?: string | null;
  externalUrl?: string | null;
  ctaLabel?: string | null;
};

export const isExternalProduct = (product: ExternalProductFields): boolean =>
  product.productType === 'DIGITAL_EXTERNAL' || Boolean(product.externalUrl?.trim());

export function externalPurchaseUrl(value?: string | null): string | null {
  const href = value?.trim();
  if (!href) return null;
  try {
    const url = new URL(href);
    return url.protocol === 'https:' && !url.username && !url.password ? href : null;
  } catch {
    return null;
  }
}

export function externalBookPurchase(product: ExternalProductFields) {
  const href = externalPurchaseUrl(product.externalUrl);
  const host = href ? new URL(href).hostname.toLowerCase() : '';
  const amazon = /(?:^|\.)amazon\.(?:com(?:\.(?:au|br|mx|sg|tr|be))?|co\.(?:uk|jp|za)|in|ca|de|fr|it|es|nl|se|pl|ie|ae|sa|eg)$/.test(host) ||
    ['a.co', 'amzn.to', 'amzn.eu'].includes(host);
  return {
    href,
    amazon,
    seller: amazon ? 'Amazon' : 'External seller',
    label: amazon ? 'Buy Book on Amazon' : product.ctaLabel?.trim() || 'Buy Book',
  };
}
