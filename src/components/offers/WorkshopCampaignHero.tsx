import { useEffect, useState } from 'react';
import { ArrowDown, ArrowRight, Award, BookOpen, Clock, Users } from 'lucide-react';
import type { PublicOfferDetails } from '../../lib/api/offerApi';
import './WorkshopCampaign.css';

export const WORKSHOP_PORTRAIT = '/images/campaigns/workshop-instructor.webp';

const socials = [
  { label: 'Instagram', href: 'https://www.instagram.com/jadmaavarmakalai/' },
  { label: 'Facebook', href: 'https://www.facebook.com/profile.php?id=61591816677608' },
  { label: 'YouTube', href: 'https://www.youtube.com/@JADMAAVarmakalai' },
  { label: 'WhatsApp', href: 'https://whatsapp.com/channel/0029VbDzWmJKQuJDkFXMU03d' },
];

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

export function WorkshopCampaignHero({ offer, onClaim, onBrowseMore }: {
  offer: PublicOfferDetails;
  onClaim: () => void;
  onBrowseMore: () => void;
}) {
  const headline = offer.headline?.trim() || offer.title;
  // Keep the exact configured heading for custom campaigns, while letting the
  // original workshop headline adopt the layered poster composition.
  const standard = /^JADMAA\s+3\s+Hours?\s+Special\s+Varmakalai\s+Workshop$/i.test(headline.trim().replace(/\s+/g, ' '));
  const promotionalPrice = offer.offerPrice;
  const savings = Math.max(0, offer.originalPrice - promotionalPrice);
  const discount = offer.discountPercent > 0 ? Math.round(offer.discountPercent)
    : savings > 0 && offer.originalPrice > 0 ? Math.round(savings / offer.originalPrice * 100) : 0;
  const limit = offer.bookingLimit && offer.bookingLimit > 0 ? offer.bookingLimit : 100;
  const remaining = Math.max(0, limit - (offer.currentBookings || 0));
  const priceLabel = `₹${promotionalPrice.toLocaleString('en-IN')}`;

  return (
    <section className="ws-hero" aria-labelledby="ws-hero-heading">
      <div className="ws-stage">
        <div className="ws-stage-glow" aria-hidden="true" />
        <div className="ws-stage-beams" aria-hidden="true" />
        <div className="ws-stage-floor" aria-hidden="true" />
        <div className="ws-stage-inner">
          <div className="ws-stage-meta">
            <span className="ws-eyebrow"><span className="ws-live-dot" />{offer.eyebrow || 'LIMITED TIME OFFER'}</span>
            {offer.countdownEnabled && offer.expiresAt && <Countdown expiresAt={offer.expiresAt} />}
          </div>
          <h1 id="ws-hero-heading" className={`ws-hero-heading${standard ? '' : ' ws-hero-heading-custom'}`}>
            {standard ? <>
              <span className="ws-hero-kicker">JADMAA <span>3 Hours Special</span></span>
              <span className="ws-hero-word">VARMAKALAI</span>
              <span className="ws-hero-workshop">WORKSHOP</span>
            </> : headline}
          </h1>

          <div className="ws-portrait">
            <img src={WORKSHOP_PORTRAIT} alt="Varma Aasan Bojagarajan" width={1364} height={2048} fetchPriority="high" />
          </div>
          <div className="ws-stage-vignette" aria-hidden="true" />

          <div className="ws-stage-info">
            <div className="ws-stage-description">
              <span className="ws-eyebrow">Traditional Tamil martial arts</span>
              <p>{offer.shortDescription || offer.description}</p>
              <div className="ws-socials" aria-label="JADMAA social channels">
                {socials.map(social => <a href={social.href} key={social.label} target="_blank" rel="noopener noreferrer">{social.label}</a>)}
              </div>
            </div>
            <div className="ws-stage-offer">
              {discount > 0 && <span className="ws-offer-tag">{discount}% OFF{savings > 0 && ` · SAVE ₹${savings.toLocaleString('en-IN')}`}</span>}
              <div className="ws-price">
                <strong>{priceLabel}</strong>
                {savings > 0 && <del>₹{offer.originalPrice.toLocaleString('en-IN')}</del>}
              </div>
              <button type="button" className="ws-button ws-button-primary" onClick={onClaim}>
                <span>{offer.ctaText || `REGISTER NOW – ${priceLabel}`}</span><ArrowRight size={20} aria-hidden="true" />
              </button>
              <button type="button" className="ws-button ws-button-secondary" onClick={onBrowseMore}>
                View Details <ArrowDown size={17} aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="ws-proof-bar">
        {[
          { icon: BookOpen, title: 'Hands-On Point Anatomy', detail: '3 hrs offline basic training' },
          { icon: Award, title: 'Verified Participation', detail: 'Varma Aasan Bojagarajan' },
          { icon: Users, title: remaining > 0 ? `Only ${remaining} Seats Left` : 'Seats Fully Booked', detail: `3 batches • ${priceLabel} fee` },
        ].map(({icon: Icon, title, detail}) => (
          <div className="ws-proof-item" key={title}>
            <Icon size={26} aria-hidden="true" />
            <div><strong>{title}</strong><span>{detail}</span></div>
          </div>
        ))}
      </div>
    </section>
  );
}
