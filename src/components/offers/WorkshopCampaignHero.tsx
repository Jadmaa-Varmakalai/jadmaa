import { workshopTamilCopy } from '../../lib/workshopTamilCopy';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { ArrowDown, ArrowRight, Clock } from 'lucide-react';
import type { PublicOfferDetails } from '../../lib/api/offerApi';
import { offerApi } from '../../lib/api/offerApi';
import './WorkshopCampaign.css';

import { resolveWorkshopContent } from '../../lib/workshopContent';
import { resolveCampaignImage } from '../../lib/campaignImage';

function Countdown({ expiresAt }: { expiresAt: string }) {
  const deadline = Date.parse(expiresAt);
  const [seconds, setSeconds] = useState(() => Math.max(0, Math.floor((deadline - Date.now()) / 1000)));

  useEffect(() => {
    const tick = () => setSeconds(Math.max(0, Math.floor((deadline - Date.now()) / 1000)));
    tick();
    const interval = window.setInterval(tick, 1000);
    return () => window.clearInterval(interval);
  }, [deadline]);

  if (!Number.isFinite(deadline)) return null;
  if (seconds === 0) return <span className="ws-countdown">Offer closed</span>;
  const days = Math.floor(seconds / 86400);
  const hours = Math.floor((seconds % 86400) / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const remainder = seconds % 60;
  return (
    <div className="ws-countdown">
      <Clock size={16} aria-hidden="true" />
      <span>Offer closes in</span>
      <strong>{days > 0 && `${days}d `}{[hours, minutes, remainder].map(value => String(value).padStart(2, '0')).join(':')}</strong>
    </div>
  );
}

export function WorkshopCampaignHero({ offer, onClaim, onBrowseMore, tamil = false }: {
  offer: PublicOfferDetails;
  onClaim: () => void;
  onBrowseMore: () => void;
  tamil?: boolean;
}) {
  const headline = offer.headline?.trim() || offer.title;
  const english = resolveWorkshopContent(offer.workshopContent).copy;
  const copy = tamil ? { ...english,
    posterBrand: 'ஜாட்மா', posterKicker: '3 மணி நேர சிறப்பு',
    posterTitle: 'வர்மக்கலை', posterSubtitle: 'பயிற்சிப் பட்டறை',
    registerButton: 'Register Now', detailsButton: 'விவரங்களை காண்க',
    mobileDescription: workshopTamilCopy.hero,
    trainerLabel: 'பயிற்சியாளர் அறிமுகம்', trainerName: workshopTamilCopy.trainer, trainerBio: workshopTamilCopy.trainerBio,
    ...offer.workshopContent?.tamil?.copy,
  } : english;
  // Keep the exact configured heading for custom campaigns, while letting the
  // original workshop headline adopt the layered poster composition.
  const standard = !!(offer.workshopContent?.copy?.posterTitle || offer.workshopContent?.copy?.posterSubtitle) || /^JADMAA\s+3\s+Hours?\s+Special\s+Varmakalai\s+Workshop$/i.test(headline.trim().replace(/\s+/g, ' '));
  const description = tamil
    ? offer.workshopContent?.tamil?.heroDescription?.trim() || workshopTamilCopy.hero
    : offer.shortDescription || offer.description;
  const promotionalPrice = offer.offerPrice;
  const savings = Math.max(0, offer.originalPrice - promotionalPrice);
  const discount = offer.discountPercent > 0 ? Math.round(offer.discountPercent)
    : savings > 0 && offer.originalPrice > 0 ? Math.round(savings / offer.originalPrice * 100) : 0;
  const limit = offer.bookingLimit && offer.bookingLimit > 0 ? offer.bookingLimit : 100;
  const [liveBookings, setLiveBookings] = useState<number | null>(null);
  const remaining = Math.max(0, limit - (liveBookings ?? offer.currentBookings ?? 0));
  const seatsText = remaining > 0
    ? `Only ${remaining} ${remaining === 1 ? 'seat' : 'seats'} available`
    : 'Seats fully booked';
  useEffect(() => {
    let active = true;
    let inFlight = false;
    setLiveBookings(null);
    const refresh = async () => {
      if (document.hidden || inFlight) return;
      inFlight = true;
      try {
        const preview = new URLSearchParams(window.location.search).get('preview') === 'true';
        const result = await offerApi.getOfferBySlug(offer.slug, preview);
        if (active && result.success && typeof result.data?.currentBookings === 'number') {
          setLiveBookings(result.data.currentBookings);
        }
      } catch {
        // Keep the last server-confirmed count if a refresh fails.
      } finally {
        inFlight = false;
      }
    };
    const timer = window.setInterval(() => { void refresh(); }, 30000);
    document.addEventListener('visibilitychange', refresh);
    return () => {
      active = false;
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', refresh);
    };
  }, [offer.slug]);

  const heroRef = useRef<HTMLElement>(null);
  useLayoutEffect(() => {
    const hero = heroRef.current;
    if (!hero) return;
    const titleWord = hero.querySelector<HTMLElement>('.ws-hero-word');
    const subtitle = hero.querySelector<HTMLElement>('.ws-hero-workshop');
    const portrait = hero.querySelector<HTMLElement>('.ws-portrait');
    const phone = window.matchMedia('(max-width: 820px)');
    let active = true;
    const measure = () => {
      if (!active) return;
      const top = hero.getBoundingClientRect().top + window.scrollY;
      const height = window.visualViewport?.height ?? window.innerHeight;
      hero.style.setProperty('--ws-available', `${Math.max(0, height - top)}px`);
      hero.style.removeProperty('--ws-subtitle-inset');
      let titleInkRight: number | undefined;
      for (const [element, property, share] of [
        [titleWord, '--ws-word-size', 0.98], [subtitle, '--ws-subtitle-size', phone.matches ? 0.51 : 0.54],
      ] as const) {
        if (!element?.firstChild || !element.parentElement) continue;
        hero.style.removeProperty(property);
        const range = document.createRange();
        range.selectNodeContents(element);
        const textWidth = range.getBoundingClientRect().width;
        const parentWidth = element.parentElement.clientWidth;
        const photo = portrait?.getBoundingClientRect();
        const headlineRight = element.parentElement.getBoundingClientRect().right;
        if (element === subtitle && titleInkRight !== undefined && !phone.matches) {
          hero.style.setProperty('--ws-subtitle-inset', `${Math.max(0, headlineRight - titleInkRight)}px`);
        }
        const stage = hero.getBoundingClientRect();
        const besidePhoto = element === subtitle && photo
          ? phone.matches
            ? headlineRight - parentWidth * 0.04 - (stage.left + stage.width * 0.57)
            : (titleInkRight ?? headlineRight) - photo.left - photo.width * 0.74 - 8
          : Infinity;
        const maxWidth = Math.min(parentWidth * share, besidePhoto);
        if (textWidth > maxWidth && maxWidth > 0) {
          const size = Number.parseFloat(getComputedStyle(element).fontSize) * maxWidth / textWidth;
          hero.style.setProperty(property, `${size}px`);
        }
        if (element === titleWord) titleInkRight = range.getBoundingClientRect().right;
      }
    };
    measure();
    void document.fonts?.ready.then(measure);
    const observer = new ResizeObserver(measure);
    for (let node: HTMLElement | null = hero; node; node = node.parentElement) {
      for (let sibling = node.previousElementSibling; sibling; sibling = sibling.previousElementSibling) observer.observe(sibling);
    }
    window.addEventListener('resize', measure);
    window.visualViewport?.addEventListener('resize', measure);
    return () => {
      active = false;
      observer.disconnect();
      window.removeEventListener('resize', measure);
      window.visualViewport?.removeEventListener('resize', measure);
    };
  }, [copy.posterTitle, copy.posterSubtitle]);
  const priceLabel = `₹${promotionalPrice.toLocaleString('en-IN')}`;

  return (
    <section ref={heroRef} className={`ws-hero${standard ? ' ws-hero-standard' : ''}`} aria-labelledby="ws-hero-heading">
      <div className="ws-stage">
        <div className="ws-stage-glow" aria-hidden="true" />
        <div className="ws-stage-beams" aria-hidden="true" />
        <div className="ws-stage-floor" aria-hidden="true" />
        <div className="ws-stage-inner">
          <div className="ws-stage-meta">
            <span className="ws-eyebrow"><span className="ws-live-dot" />{offer.eyebrow || 'LIMITED TIME OFFER'}</span>
            {offer.countdownEnabled && offer.expiresAt && <Countdown expiresAt={offer.expiresAt} />}
          </div>
          <div className="ws-poster">
            <h1 id="ws-hero-heading" className={`ws-hero-heading${standard ? '' : ' ws-hero-heading-custom'}`}>
              {standard ? <>
                <span className="ws-hero-kicker">{copy.posterBrand} <span>{copy.posterKicker}</span></span>
                <span className="ws-hero-word">{copy.posterTitle}</span>
                <span className="ws-hero-workshop">{copy.posterSubtitle}</span>
              </> : tamil ? `${copy.posterBrand} ${copy.posterKicker} ${copy.posterTitle} ${copy.posterSubtitle}` : headline}
            </h1>

            <div className="ws-portrait">
              <picture>
                <source media="(max-width: 820px)" srcSet={resolveCampaignImage(offer, 'mobile')} />
                <img src={resolveCampaignImage(offer, 'desktop')} alt={copy.trainerName} width={1364} height={2048} fetchPriority="high" />
              </picture>
            </div>
          </div>
          <div className="ws-stage-vignette" aria-hidden="true" />

          <div className="ws-stage-info">
            <div className="ws-stage-description">
              <p className="ws-seat-callout ws-desktop-copy" aria-live="polite">{seatsText}</p>
              <span className="ws-eyebrow">{copy.descriptionLabel}</span>
              <p className="ws-desktop-copy">{description}</p>
              <p className="ws-hero-description ws-mobile-copy text-[11px]">{(tamil ? offer.workshopContent?.tamil?.heroDescription?.trim() : null) || copy.mobileDescription || description}</p>
            </div>
            <div className="ws-stage-offer">
              <p className="ws-seat-callout ws-mobile-copy text-xs" aria-live="polite">
                {remaining > 0 ? <>Only <strong>{remaining}</strong> {remaining === 1 ? 'seat' : 'seats'} available</> : seatsText}
              </p>
              {discount > 0 && <span className="ws-offer-tag">{discount}% OFF{savings > 0 && ` · SAVE ₹${savings.toLocaleString('en-IN')}`}</span>}
              <div className="ws-price">
                <strong>{priceLabel}</strong>
                {savings > 0 && <del>₹{offer.originalPrice.toLocaleString('en-IN')}</del>}
              </div>
              <button type="button" className="ws-button ws-button-primary" onClick={onClaim}>
                <span>{copy.registerButton}</span><ArrowRight size={20} aria-hidden="true" />
              </button>
              <button type="button" className="ws-button ws-button-secondary" onClick={onBrowseMore}>
                {copy.detailsButton} <ArrowDown size={17} aria-hidden="true" />
              </button>
            </div>
          </div>

          <div className="ws-stage-bottom">
            <div className="ws-trainer-strip">
              <span className="ws-eyebrow">{copy.trainerLabel}</span>
              <h2>{copy.trainerName}</h2>
              <p>{copy.trainerBio}</p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
