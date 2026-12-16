import {Play, Square, Trash2} from 'lucide-react';
import type {OfferMix, RideRecord, ScreeningSettings} from '../types';
import {formatINR, formatKm, formatRate, formatTime} from '../utils/screening';

interface SimulatorViewProps {
  settings: ScreeningSettings;
  rides: RideRecord[];
  isStreaming: boolean;
  intervalSec: number;
  offerMix: OfferMix;
  autoLogQualifying: boolean;
  onTriggerOnce: () => void;
  onToggleStream: () => void;
  onChangeInterval: (sec: number) => void;
  onChangeMix: (mix: OfferMix) => void;
  onToggleAutoLog: () => void;
  onClearSimulated: () => void;
}

const INTERVAL_OPTIONS = [4, 6, 10];

const MIX_OPTIONS: {value: OfferMix; label: string}[] = [
  {value: 'balanced', label: 'Balanced'},
  {value: 'high-value', label: 'High value'},
  {value: 'strict-rejects', label: 'Mostly low'},
];

export function SimulatorView({
  settings,
  rides,
  isStreaming,
  intervalSec,
  offerMix,
  autoLogQualifying,
  onTriggerOnce,
  onToggleStream,
  onChangeInterval,
  onChangeMix,
  onToggleAutoLog,
  onClearSimulated,
}: SimulatorViewProps) {
  const simulatedRides = rides.filter((r) => r.source === 'simulated');

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold text-[#F3F6FA]">Test Alert Simulator</h1>
        <p className="mt-1 text-sm text-[#94A3B8]">
          Generate sample local ride offers to test your screening rules and notification beeps.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <section className="lg:col-span-7 rounded-2xl bg-[#11151B] border border-[#222B38] p-5 sm:p-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-lg font-bold text-[#F3F6FA]">
                {isStreaming ? 'Auto-stream running' : 'Ready to simulate'}
              </h2>
              <p className="text-xs text-[#94A3B8] mt-0.5">
                {isStreaming
                  ? `Sending one local offer every ${intervalSec} seconds.`
                  : 'Trigger a single offer or run a timed local stream.'}
              </p>
            </div>

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={onTriggerOnce}
                className="inline-flex items-center justify-center gap-2 min-h-[48px] px-4 rounded-xl bg-[#22E584] text-sm font-semibold text-[#05130B] hover:bg-[#36ec91] active:scale-[0.98] transition-[transform,background-color] duration-150 whitespace-nowrap cursor-pointer"
              >
                <Play className="w-4 h-4" aria-hidden="true" />
                <span>Send one</span>
              </button>

              <button
                type="button"
                onClick={onToggleStream}
                aria-pressed={isStreaming}
                className={`inline-flex items-center justify-center gap-2 min-h-[48px] px-4 rounded-xl border text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                  isStreaming
                    ? 'bg-[#F43F5E]/15 border-[#F43F5E] text-[#F43F5E] hover:bg-[#F43F5E]/25'
                    : 'bg-[#181E27] border-[#222B38] text-[#F3F6FA] hover:bg-[#222B38]'
                }`}
              >
                {isStreaming ? (
                  <>
                    <Square className="w-4 h-4" aria-hidden="true" />
                    <span>Stop stream</span>
                  </>
                ) : (
                  <>
                    <Play className="w-4 h-4" aria-hidden="true" />
                    <span>Start stream</span>
                  </>
                )}
              </button>
            </div>
          </div>

          <div className="mt-6 pt-5 border-t border-[#222B38] grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div>
              <p className="text-xs font-semibold text-[#94A3B8] mb-2">Stream interval</p>
              <div
                role="group"
                aria-label="Stream interval"
                className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-[#090B0E] border border-[#222B38]"
              >
                {INTERVAL_OPTIONS.map((sec) => (
                  <button
                    key={sec}
                    type="button"
                    aria-pressed={intervalSec === sec}
                    onClick={() => onChangeInterval(sec)}
                    className={`min-h-[42px] rounded-lg text-xs font-num font-semibold transition-colors cursor-pointer ${
                      intervalSec === sec
                        ? 'bg-[#181E27] text-[#F3F6FA]'
                        : 'text-[#94A3B8] hover:text-[#F3F6FA]'
                    }`}
                  >
                    {sec}s
                  </button>
                ))}
              </div>
            </div>

            <div>
              <p className="text-xs font-semibold text-[#94A3B8] mb-2">Offer quality mix</p>
              <div
                role="group"
                aria-label="Offer quality mix"
                className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-[#090B0E] border border-[#222B38]"
              >
                {MIX_OPTIONS.map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    aria-pressed={offerMix === opt.value}
                    onClick={() => onChangeMix(opt.value)}
                    className={`min-h-[42px] rounded-lg text-xs font-semibold transition-colors whitespace-nowrap px-2 cursor-pointer ${
                      offerMix === opt.value
                        ? 'bg-[#181E27] text-[#F3F6FA]'
                        : 'text-[#94A3B8] hover:text-[#F3F6FA]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="mt-5 pt-5 border-t border-[#222B38] flex items-center justify-between gap-4">
            <div className="min-w-0">
              <p className="text-sm font-semibold text-[#F3F6FA]">
                Auto-log qualifying test rides
              </p>
              <p className="text-xs text-[#94A3B8] mt-0.5">
                Applies only to simulated offers here when screening is On. Does not interact with
                external apps.
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={autoLogQualifying}
              aria-label="Auto-log qualifying simulated rides"
              onClick={onToggleAutoLog}
              className={`w-12 h-7 rounded-full p-1 flex items-center shrink-0 transition-colors cursor-pointer ${
                autoLogQualifying ? 'bg-[#22E584] justify-end' : 'bg-[#181E27] border border-[#222B38] justify-start'
              }`}
            >
              <span
                className={`w-5 h-5 rounded-full transition-colors ${
                  autoLogQualifying ? 'bg-[#05130B]' : 'bg-[#94A3B8]'
                }`}
              />
            </button>
          </div>

          <div className="mt-5 pt-4 border-t border-[#222B38] text-xs text-[#94A3B8]">
            Active rules: <span className="text-[#F3F6FA] font-semibold">{settings.enabled ? 'On' : 'Paused'}</span>
            <span aria-hidden="true"> · </span>
            Min <span className="font-num text-[#F3F6FA]">{formatINR(settings.minFare)}</span>
            <span aria-hidden="true"> · </span>
            Pickup ≤ <span className="font-num text-[#F3F6FA]">{formatKm(settings.maxPickupKm)}</span>
            <span aria-hidden="true"> · </span>
            Rate ≥{' '}
            <span className="font-num text-[#F3F6FA]">
              {settings.minFarePerKm > 0 ? formatRate(settings.minFarePerKm) : 'Off'}
            </span>
          </div>
        </section>

        <section className="lg:col-span-5 rounded-2xl bg-[#11151B] border border-[#222B38] p-5 sm:p-6">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold text-[#F3F6FA]">Simulated Log</h2>
              <p className="text-xs text-[#94A3B8] mt-0.5 font-num">
                {simulatedRides.length} {simulatedRides.length === 1 ? 'entry' : 'entries'}
              </p>
            </div>
            {simulatedRides.length > 0 && (
              <button
                type="button"
                onClick={onClearSimulated}
                className="inline-flex items-center gap-1.5 min-h-[40px] px-3 rounded-xl text-xs font-semibold text-[#F43F5E] hover:bg-[#181E27] whitespace-nowrap cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Clear test rides</span>
              </button>
            )}
          </div>

          {simulatedRides.length === 0 ? (
            <p className="mt-5 pt-5 border-t border-[#222B38] text-sm text-[#94A3B8]">
              No simulated rides logged yet. Tap <span className="text-[#F3F6FA]">Send one</span> to
              preview an incoming offer.
            </p>
          ) : (
            <ul className="mt-4 divide-y divide-[#222B38] border-t border-[#222B38] max-h-[380px] overflow-y-auto">
              {simulatedRides.slice(0, 12).map((ride) => {
                const totalKm = ride.pickupKm + ride.tripKm;
                return (
                  <li key={ride.id} className="py-3 flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-[#F3F6FA] truncate">
                        {ride.note || `${ride.platform} test offer`}
                      </p>
                      <p className="mt-0.5 text-xs text-[#94A3B8] truncate">
                        {ride.platform}
                        <span aria-hidden="true"> · </span>
                        <span className="font-num">{formatKm(ride.pickupKm)} pickup</span>
                        <span aria-hidden="true"> · </span>
                        <span className="font-num">
                          {formatRate(totalKm > 0 ? ride.fare / totalKm : null)}
                        </span>
                        <span aria-hidden="true"> · </span>
                        <span className="font-num">{formatTime(ride.createdAt)}</span>
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="font-num text-sm font-semibold text-[#F3F6FA]">
                        {formatINR(ride.fare)}
                      </p>
                      <p
                        className={`text-xs font-semibold mt-0.5 ${
                          ride.outcome === 'accepted' ? 'text-[#22E584]' : 'text-[#F43F5E]'
                        }`}
                      >
                        {ride.outcome === 'accepted' ? 'Accepted' : 'Skipped'}
                      </p>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
