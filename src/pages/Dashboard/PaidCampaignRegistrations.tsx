import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, CircleCheck } from 'lucide-react';
import { offerApi, type PaidCampaignRegistration } from '../../lib/api/offerApi';
import { formatCampaignEventDate, isCampaignEventPast } from '../../lib/campaignEventDate';
import { useAuth } from '../../context/AuthContext';

export function PaidCampaignRegistrations() {
  const { isLoggedIn } = useAuth();
  const [registrations, setRegistrations] = useState<PaidCampaignRegistration[]>([]);
  const [failed, setFailed] = useState(false);
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 30000);
    const refresh = () => setNow(new Date());
    document.addEventListener('visibilitychange', refresh);
    return () => { window.clearInterval(timer); document.removeEventListener('visibilitychange', refresh); };
  }, []);
  useEffect(() => {
    let active = true;
    if (isLoggedIn) void offerApi.getMyPaidCampaignRegistrations().then(
      result => { if (active) setRegistrations(result.data ?? []); },
      () => { if (active) setFailed(true); },
    );
    else setRegistrations([]);
    return () => { active = false; };
  }, [isLoggedIn]);
  if (!isLoggedIn || (!failed && registrations.length === 0)) return null;
  const active = registrations.filter(row => !isCampaignEventPast(row.eventDate, now));
  const past = registrations.filter(row => isCampaignEventPast(row.eventDate, now));
  const renderRow = (row: PaidCampaignRegistration) => (
            <li className="grid min-w-0 gap-3 px-4 py-4 sm:px-6 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)_auto] lg:items-center lg:gap-6" key={row.id}>
              <div className="min-w-0">
                <div className="mb-1.5 inline-flex items-center gap-1.5 text-xs font-bold text-emerald-800">
                  <CircleCheck className="size-3.5 shrink-0" aria-hidden="true" />
                  Confirmed
                </div>
                <h3 className="text-base font-bold leading-snug text-[#2B2521] sm:text-lg">{row.offer?.title ?? 'JADMAA campaign'}</h3>
                <p className="mb-0 mt-1.5 break-all text-xs leading-snug text-[#66574C]">Reference: {row.registrationNumber}</p>
              </div>
              {row.batchName && row.batchTime ? (
                <div className="rounded-lg border border-[#EEE3D9] bg-[#FAF6F0] px-3.5 py-2.5">
                  <p className="m-0 text-[11px] font-bold uppercase tracking-[.08em] text-[#A91414]">Your workshop slot · {row.batchName}</p>
                  <p className="m-0 mt-1 text-base font-bold leading-snug text-[#2B2521]">{row.batchTime} IST</p>
                  <p className="m-0 mt-1 text-xs text-[#5C5148]">{formatCampaignEventDate(row.eventDate) ?? 'Event date to be announced'}</p>
                </div>
              ) : formatCampaignEventDate(row.eventDate) ? (
                <p className="m-0 text-sm font-semibold text-[#2B2521]">Event date: {formatCampaignEventDate(row.eventDate)}</p>
              ) : <div aria-hidden="true" className="hidden lg:block" />}
              <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 lg:flex-nowrap lg:gap-x-5">
                <div className="min-w-max">
                  <div className="text-[11px] font-semibold text-[#5C5148]">Amount paid</div>
                  <div className="mt-0.5 text-base font-bold text-[#2B2521]">₹{(row.amountPaise / 100).toLocaleString('en-IN')}</div>
                </div>
                {row.offer?.slug && (
                  <Link className="inline-flex min-h-10 items-center gap-1.5 rounded-md border border-[#E3C8C2] px-3 text-sm font-bold text-[#A91414] hover:bg-[#FAF6F0] focus-visible:outline-2 focus-visible:outline-[#A91414] focus-visible:outline-offset-2"
                    to={`/offers/${encodeURIComponent(row.offer.slug)}?registration=${encodeURIComponent(row.id)}`}>
                    View confirmation <ArrowRight className="size-4 shrink-0" aria-hidden="true" />
                  </Link>
                )}
              </div>
            </li>
  );
  return (
    <section className="overflow-hidden rounded-2xl border border-[#EADBCD] bg-white" aria-label="Paid campaign registrations">
      <div className="border-b border-[#EEE3D9] bg-[#FAF6F0] px-4 py-4 sm:px-6">
        <span className="text-[11px] font-bold uppercase tracking-[.16em] text-[#A91414]">My bookings</span>
        <h2 className="mt-1 text-xl font-extrabold text-[#2B2521] sm:text-2xl">Paid campaign registrations</h2>
      </div>
      {failed ? <p className="px-4 py-4 text-sm text-[#5C5148]">Could not load registrations. Refresh to try again.</p> : (
        <>
          {active.length > 0 && <ul aria-label="Active campaign registrations" className="divide-y divide-[#EEE3D9]">{active.map(renderRow)}</ul>}
          {past.length > 0 && (
            <details className="border-t border-[#EEE3D9]">
              <summary className="cursor-pointer px-4 py-3 text-sm font-bold text-[#5C5148] sm:px-6">
                Past registrations ({past.length})
              </summary>
              <ul aria-label="Past campaign registrations" className="divide-y divide-[#EEE3D9]">{past.map(renderRow)}</ul>
            </details>
          )}
        </>
      )}
    </section>
  );
}
