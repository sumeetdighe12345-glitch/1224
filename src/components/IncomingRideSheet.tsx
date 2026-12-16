import {AlertTriangle, CheckCircle2, X} from 'lucide-react';
import {useEffect, useState} from 'react';
import type {ScreeningSettings, SimulatedOffer} from '../types';
import {evaluateRide, formatINR, formatKm, formatRate} from '../utils/screening';

interface IncomingRideSheetProps {
  offer: SimulatedOffer | null;
  settings: ScreeningSettings;
  onAccept: (offer: SimulatedOffer) => void;
  onSkip: (offer: SimulatedOffer) => void;
  onDismiss: () => void;
}

export function IncomingRideSheet({
  offer,
  settings,
  onAccept,
  onSkip,
  onDismiss,
}: IncomingRideSheetProps) {
  const [remainingSec, setRemainingSec] = useState(0);

  useEffect(() => {
    if (!offer) return;
    const update = () => {
      const elapsed = (Date.now() - offer.createdAt) / 1000;
      const left = Math.max(0, offer.expiresInSec - elapsed);
      setRemainingSec(left);
    };
    update();
    const timer = window.setInterval(update, 100);
    return () => window.clearInterval(timer);
  }, [offer]);

  if (!offer) return null;

  const result = evaluateRide(offer.fare, offer.pickupKm, offer.tripKm, settings);
  const progress = Math.max(0, Math.min(1, remainingSec / offer.expiresInSec));

  return (
    <div
      className="fixed inset-0 z-50 flex items-end md:items-end md:justify-end bg-black/55 md:bg-transparent md:pointer-events-none"
      role="dialog"
      aria-modal="false"
      aria-labelledby="sim-offer-heading"
    >
      <div className="w-full md:w-[400px] md:m-6 rounded-t-3xl md:rounded-2xl bg-[#11151B] border-t md:border border-[#222B38] p-5 sm:p-6 pb-[calc(1.25rem+env(safe-area-inset-bottom,0px))] md:pb-6 md:pointer-events-auto animate-sheet-rise shadow-2xl">
        <div className="w-10 h-1 bg-[#222B38] rounded-full mx-auto mb-4 md:hidden" aria-hidden="true" />

        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs text-[#94A3B8]">
              Local test alert · {offer.platform} ·{' '}
              <span className="font-num">{Math.ceil(remainingSec)}s</span>
            </p>
            <h2
              id="sim-offer-heading"
              className="mt-1 font-num text-3xl font-semibold text-[#F3F6FA] leading-none"
            >
              {formatINR(offer.fare)}
            </h2>
          </div>

          <button
            type="button"
            onClick={onDismiss}
            aria-label="Dismiss test alert"
            className="min-h-[44px] min-w-[44px] -mt-2 -mr-2 flex items-center justify-center rounded-xl text-[#94A3B8] hover:text-[#F3F6FA] hover:bg-[#181E27] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <p className="mt-2 text-sm text-[#F3F6FA] truncate">{offer.note}</p>
        <p className="mt-1 text-xs text-[#94A3B8] font-num">
          {formatKm(offer.pickupKm)} pickup · {formatKm(offer.tripKm)} trip ·{' '}
          {formatRate(result.farePerTotalKm)} total
        </p>

        <div className="mt-4 pt-3 border-t border-[#222B38]">
          {result.screeningPaused ? (
            <div className="flex items-center gap-2 text-sm text-[#F59E0B] font-semibold">
              <AlertTriangle className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Screening paused — manual decision</span>
            </div>
          ) : result.passes ? (
            <div className="flex items-center gap-2 text-sm text-[#22E584] font-semibold">
              <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Meets all active screening rules</span>
            </div>
          ) : (
            <div className="flex items-start gap-2 text-sm text-[#F43F5E]">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
              <div>
                <p className="font-semibold">Does not meet rules</p>
                <p className="text-xs text-[#94A3B8] mt-0.5">{result.reasons.join(' · ')}</p>
              </div>
            </div>
          )}
        </div>

        <svg
          className="mt-4 h-1 w-full rounded-full overflow-hidden block"
          viewBox="0 0 100 2"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <rect x="0" y="0" width="100" height="2" fill="#181E27" />
          <rect
            x="0"
            y="0"
            width={Math.max(0, Math.min(100, progress * 100))}
            height="2"
            fill={result.passes ? '#22E584' : '#F43F5E'}
          />
        </svg>

        <div className="mt-4 grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => onSkip(offer)}
            className="min-h-[48px] rounded-xl bg-[#181E27] border border-[#222B38] text-sm font-semibold text-[#F3F6FA] hover:bg-[#222B38] active:scale-[0.98] transition-[transform,background-color] duration-150 cursor-pointer"
          >
            Skip
          </button>
          <button
            type="button"
            onClick={() => onAccept(offer)}
            className="min-h-[48px] rounded-xl bg-[#22E584] text-sm font-semibold text-[#05130B] hover:bg-[#36ec91] active:scale-[0.98] transition-[transform,background-color] duration-150 cursor-pointer"
          >
            Accept (Log)
          </button>
        </div>

        <p className="mt-3 text-[11px] text-[#94A3B8] text-center">
          Simulated locally — does not accept rides in {offer.platform}.
        </p>
      </div>
    </div>
  );
}
