import { useEffect, useState } from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { CheckCircle2 } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { formatCampaignEventDate } from '../../lib/campaignEventDate';
import { offerApi, type PaidCampaignRegistration, type PublicOfferDetails } from '../../lib/api/offerApi';

export function useCampaignCheckout(offer?: PublicOfferDetails, routeSlug?: string) {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const location = useLocation();
  const { isLoggedIn, loading } = useAuth();
  const id = params.get('registration');
  const preview = params.get('preview') === 'true';
  const enabled = Boolean(offer?.hostedCheckoutEnabled);
  const slug = offer?.slug ?? routeSlug;
  const [status, setStatus] = useState<PaidCampaignRegistration | null>(null);
  const [failure, setFailure] = useState('');
  const [check, setCheck] = useState(0);

  const goToSignIn = () => navigate('/login?redirect=' + encodeURIComponent(location.pathname + location.search));
  // The receipt is verified server-side; provider callback query fields aren't needed in the URL.
  useEffect(() => {
    if (!id) return;
    const next = new URLSearchParams(params);
    const providerKeys = [...next.keys()].filter(key => key.startsWith('razorpay_'));
    if (!providerKeys.length) return;
    for (const key of providerKeys) next.delete(key);
    navigate({ pathname: location.pathname, search: next.toString(), hash: location.hash }, { replace: true });
  }, [id, location.hash, location.pathname, navigate, params]);

  useEffect(() => {
    if (!id || !slug || preview || loading || !isLoggedIn) return;
    let active = true;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let attempts = 0;
    const verify = async () => {
      try {
        const result = await offerApi.getCampaignCheckoutStatus(slug, id);
        if (!active) return;
        setStatus(result.data);
        setFailure('');
        if (result.data.status === 'HOLD' && ++attempts < 6) timer = setTimeout(verify, 5000);
      } catch (err) {
        if (active) setFailure(err instanceof Error ? err.message : 'Payment status could not be verified.');
      }
    };
    void verify();
    return () => { active = false; if (timer) clearTimeout(timer); };
  }, [check, id, isLoggedIn, loading, preview, slug]);

  const begin = async (details: Record<string, unknown>) => {
    if (!slug || !enabled || preview) throw new Error('Online payment is unavailable in this preview.');
    if (!isLoggedIn) { goToSignIn(); return; }
    const { data } = await offerApi.startCampaignCheckout(slug, details);
    if (data.status === 'CONFIRMED') {
      const next = new URLSearchParams(params);
      next.set('registration', data.id);
      navigate({ pathname: location.pathname, search: next.toString(), hash: location.hash }, { replace: true });
      setStatus(data);
      return;
    }
    const checkout = data.checkoutUrl ? new URL(data.checkoutUrl) : null;
    if (!checkout || checkout.protocol !== 'https:' || !['rzp.io', 'razorpay.com', 'pages.razorpay.com'].includes(checkout.hostname)) {
      throw new Error('A verified Razorpay checkout link was not returned. Please try again.');
    }
    window.location.assign(checkout.href);
  };

  const restart = () => {
    const next = new URLSearchParams();
    if (preview) next.set('preview', 'true');
    navigate({ pathname: location.pathname, search: next.toString(), hash: location.hash }, { replace: true });
    setStatus(null);
    setFailure('');
  };
  return { enabled, preview, id, status, failure, begin, restart, loading, isLoggedIn, goToSignIn, recheck: () => setCheck(x => x + 1) };
}

type CheckoutState = ReturnType<typeof useCampaignCheckout>;
export function CampaignCheckoutStatus({ checkout, tamil = false }: { checkout: CheckoutState; tamil?: boolean }) {
  const t = (en: string, ta: string) => tamil ? ta : en;
  const { status, failure, loading, isLoggedIn } = checkout;
  if (status?.status === 'CONFIRMED') return (
    <div className="ws-success rounded-xl border border-emerald-600/40 p-5 text-center space-y-3 text-[#E8DDD0]" role="status">
      <CheckCircle2 className="mx-auto size-10 text-emerald-400" aria-hidden="true" />
      <h3 className="text-lg font-bold text-white">{t('Registration confirmed', 'பதிவு உறுதி செய்யப்பட்டது')}</h3>
      <p>{t('Reference:', 'பதிவு எண்:')} <strong className="break-all">{status.registrationNumber}</strong>{t(' · Paid:', ' · செலுத்தியது:')} ₹{(status.amountPaise / 100).toLocaleString('en-IN')}</p>
      {formatCampaignEventDate(status.eventDate) && <p>{t('Event date:', 'பயிற்சி நாள்:')} <strong>{formatCampaignEventDate(status.eventDate)}</strong></p>}
      {status.batchName && status.batchTime && <p><strong>{status.batchName} · {status.batchTime} IST</strong></p>}
      <a className="inline-block text-white font-bold underline underline-offset-4" href="/student/orders">{t('View in My Orders', 'எனது ஆர்டர்களில் காண்க')}</a>
    </div>
  );
  if (status?.status === 'EXPIRED') return (
    <div className="rounded-xl border border-[#D97706]/30 p-5 space-y-3">
      <p>{t('Your Razorpay checkout has expired. No registration was confirmed.', 'கட்டணம் செலுத்துவதற்கான நேரம் முடிந்துவிட்டது. பதிவு உறுதி செய்யப்படவில்லை.')}</p>
      <button type="button" className="font-bold underline" onClick={checkout.restart}>{t('Start again', 'மீண்டும் தொடங்குங்கள்')}</button>
    </div>
  );
  return (
    <div className="rounded-xl border border-[#D97706]/30 p-5 space-y-3 text-[#E8DDD0]" role="status">
      <h3 className="font-bold text-white">{!loading && !isLoggedIn ? t('Sign in to verify payment', 'கட்டணத்தைச் சரிபார்க்க உள்நுழையுங்கள்') : t('Checking payment', 'கட்டணம் சரிபார்க்கப்படுகிறது')}</h3>
      <p>{failure ? t(failure, 'கட்டண நிலையைச் சரிபார்க்க முடியவில்லை. மீண்டும் முயற்சிக்கவும்.') : t('Your registration will be confirmed only after Razorpay verifies your payment. If you already paid, do not pay again.', 'Razorpay கட்டணத்தைச் சரிபார்த்த பிறகே பதிவு உறுதியாகும். ஏற்கெனவே கட்டணம் செலுத்தியிருந்தால் மீண்டும் செலுத்த வேண்டாம்.')}</p>
      {!loading && !isLoggedIn
        ? <button type="button" className="font-bold underline" onClick={checkout.goToSignIn}>{t('Sign in', 'உள்நுழையுங்கள்')}</button>
        : <button type="button" className="font-bold underline" onClick={checkout.recheck}>{t('Check payment status', 'கட்டண நிலையைப் பார்க்கவும்')}</button>}
    </div>
  );
}
