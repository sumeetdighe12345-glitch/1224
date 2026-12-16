import {ArrowLeftRight, Play, Plus, Trash2} from 'lucide-react';
import {useMemo, useState} from 'react';
import type {AppView, Platform, RideOutcome, RideRecord} from '../types';
import {
  computeShiftStats,
  formatINR,
  formatKm,
  formatRate,
  formatTime,
  isSameLocalDay,
  PLATFORMS,
} from '../utils/screening';

interface HistoryViewProps {
  rides: RideRecord[];
  onToggleOutcome: (id: string) => void;
  onDeleteRide: (id: string) => void;
  onClearRides: () => void;
  onTriggerSimOffer: () => void;
  onNavigate: (view: AppView) => void;
}

type RangeFilter = 'today' | 'all';
type OutcomeFilter = 'all' | RideOutcome;
type PlatformFilter = 'All' | Platform;

export function HistoryView({
  rides,
  onToggleOutcome,
  onDeleteRide,
  onClearRides,
  onTriggerSimOffer,
  onNavigate,
}: HistoryViewProps) {
  const [range, setRange] = useState<RangeFilter>('today');
  const [outcome, setOutcome] = useState<OutcomeFilter>('all');
  const [platform, setPlatform] = useState<PlatformFilter>('All');
  const [confirmClear, setConfirmClear] = useState(false);

  const rangeRides = useMemo(
    () => (range === 'today' ? rides.filter((r) => isSameLocalDay(r.createdAt)) : rides),
    [rides, range],
  );

  const filteredRides = useMemo(() => {
    return rangeRides.filter((r) => {
      if (outcome !== 'all' && r.outcome !== outcome) return false;
      if (platform !== 'All' && r.platform !== platform) return false;
      return true;
    });
  }, [rangeRides, outcome, platform]);

  const stats = useMemo(() => computeShiftStats(rangeRides), [rangeRides]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#F3F6FA]">Ride History</h1>
          <p className="mt-1 text-sm text-[#94A3B8]">
            Saved locally on this device. Flip any outcome or filter by platform.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div
            role="group"
            aria-label="Date range"
            className="inline-flex p-1 rounded-xl bg-[#11151B] border border-[#222B38]"
          >
            {(['today', 'all'] as const).map((item) => (
              <button
                key={item}
                type="button"
                aria-pressed={range === item}
                onClick={() => setRange(item)}
                className={`min-h-[38px] px-3.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                  range === item
                    ? 'bg-[#181E27] text-[#F3F6FA]'
                    : 'text-[#94A3B8] hover:text-[#F3F6FA]'
                }`}
              >
                {item === 'today' ? 'Today' : 'All time'}
              </button>
            ))}
          </div>

          {rides.length > 0 && !confirmClear && (
            <button
              type="button"
              onClick={() => setConfirmClear(true)}
              className="inline-flex items-center gap-1.5 min-h-[46px] px-3.5 rounded-xl bg-[#11151B] border border-[#222B38] text-xs font-semibold text-[#F43F5E] hover:bg-[#181E27] whitespace-nowrap cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Clear all</span>
            </button>
          )}

          {confirmClear && (
            <div className="inline-flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  onClearRides();
                  setConfirmClear(false);
                }}
                className="min-h-[46px] px-3.5 rounded-xl bg-[#F43F5E] text-xs font-semibold text-[#F3F6FA] whitespace-nowrap cursor-pointer"
              >
                Confirm clear
              </button>
              <button
                type="button"
                onClick={() => setConfirmClear(false)}
                className="min-h-[46px] px-3 rounded-xl bg-[#181E27] text-xs font-semibold text-[#F3F6FA] whitespace-nowrap cursor-pointer"
              >
                Cancel
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Shift Totals Row */}
      <div className="rounded-2xl bg-[#11151B] border border-[#222B38] p-5 grid grid-cols-2 lg:grid-cols-4 gap-5">
        <div>
          <p className="text-xs text-[#94A3B8]">Accepted earnings</p>
          <p className="mt-1 font-num text-2xl font-semibold text-[#22E584]">
            {formatINR(stats.totalEarnings)}
          </p>
        </div>
        <div>
          <p className="text-xs text-[#94A3B8]">Accepted / Skipped</p>
          <p className="mt-1 font-num text-2xl font-semibold text-[#F3F6FA]">
            {stats.acceptedCount}{' '}
            <span className="text-base text-[#94A3B8] font-normal">/ {stats.skippedCount}</span>
          </p>
        </div>
        <div>
          <p className="text-xs text-[#94A3B8]">Average rate</p>
          <p className="mt-1 font-num text-2xl font-semibold text-[#F3F6FA]">
            {formatRate(stats.avgFarePerKm)}
          </p>
        </div>
        <div>
          <p className="text-xs text-[#94A3B8]">Rule match rate</p>
          <p className="mt-1 font-num text-2xl font-semibold text-[#F3F6FA]">
            {stats.matchRate === null ? '—' : `${stats.matchRate}%`}
          </p>
        </div>
      </div>

      {/* Filters + List */}
      <section className="rounded-2xl bg-[#11151B] border border-[#222B38] p-5 sm:p-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div
            role="group"
            aria-label="Filter by outcome"
            className="inline-flex p-1 rounded-xl bg-[#090B0E] border border-[#222B38] self-start"
          >
            {(['all', 'accepted', 'skipped'] as const).map((item) => (
              <button
                key={item}
                type="button"
                aria-pressed={outcome === item}
                onClick={() => setOutcome(item)}
                className={`min-h-[38px] px-3.5 rounded-lg text-xs font-semibold capitalize transition-colors whitespace-nowrap cursor-pointer ${
                  outcome === item
                    ? 'bg-[#181E27] text-[#F3F6FA]'
                    : 'text-[#94A3B8] hover:text-[#F3F6FA]'
                }`}
              >
                {item}
              </button>
            ))}
          </div>

          <div
            role="group"
            aria-label="Filter by platform"
            className="inline-flex flex-wrap p-1 rounded-xl bg-[#090B0E] border border-[#222B38] self-start"
          >
            {(['All', ...PLATFORMS] as PlatformFilter[]).map((item) => (
              <button
                key={item}
                type="button"
                aria-pressed={platform === item}
                onClick={() => setPlatform(item)}
                className={`min-h-[38px] px-3 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                  platform === item
                    ? 'bg-[#181E27] text-[#F3F6FA]'
                    : 'text-[#94A3B8] hover:text-[#F3F6FA]'
                }`}
              >
                {item}
              </button>
            ))}
          </div>
        </div>

        {filteredRides.length === 0 ? (
          <div className="mt-6 pt-8 pb-6 border-t border-[#222B38] text-center">
            <p className="text-base font-semibold text-[#F3F6FA]">
              {rides.length === 0 ? 'Your ride log is empty' : 'No rides match these filters'}
            </p>
            <p className="mt-1 text-sm text-[#94A3B8] max-w-md mx-auto">
              {rides.length === 0
                ? 'Log your first offer from the Dashboard or trigger a simulated alert to see earnings totals here.'
                : 'Switch the outcome, platform, or date range above to view other entries.'}
            </p>
            {rides.length === 0 && (
              <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => onNavigate('dashboard')}
                  className="inline-flex items-center gap-2 min-h-[44px] px-4 rounded-xl bg-[#22E584] text-sm font-semibold text-[#05130B] cursor-pointer"
                >
                  <Plus className="w-4 h-4" aria-hidden="true" />
                  <span>Log first ride</span>
                </button>
                <button
                  type="button"
                  onClick={onTriggerSimOffer}
                  className="inline-flex items-center gap-2 min-h-[44px] px-4 rounded-xl bg-[#181E27] border border-[#222B38] text-sm font-semibold text-[#F3F6FA] cursor-pointer"
                >
                  <Play className="w-4 h-4" aria-hidden="true" />
                  <span>Test alert</span>
                </button>
              </div>
            )}
          </div>
        ) : (
          <ul className="mt-5 divide-y divide-[#222B38] border-t border-[#222B38]">
            {filteredRides.map((ride) => {
              const totalKm = ride.pickupKm + ride.tripKm;
              const rate = totalKm > 0 ? ride.fare / totalKm : null;
              return (
                <li
                  key={ride.id}
                  className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="flex items-baseline gap-2.5 flex-wrap">
                      <span className="font-num text-base font-semibold text-[#F3F6FA]">
                        {formatINR(ride.fare)}
                      </span>
                      <span
                        className={`text-xs font-semibold ${
                          ride.outcome === 'accepted' ? 'text-[#22E584]' : 'text-[#F43F5E]'
                        }`}
                      >
                        {ride.outcome === 'accepted' ? 'Accepted' : 'Skipped'}
                      </span>
                      <span className="text-sm text-[#F3F6FA] truncate">
                        {ride.note || `${ride.platform} ride`}
                      </span>
                    </div>

                    <p className="mt-1 text-xs text-[#94A3B8]">
                      <span>{ride.platform}</span>
                      <span aria-hidden="true"> · </span>
                      <span className="font-num">{formatKm(ride.pickupKm)} pickup</span>
                      <span aria-hidden="true"> · </span>
                      <span className="font-num">{formatKm(ride.tripKm)} trip</span>
                      <span aria-hidden="true"> · </span>
                      <span className="font-num">{formatRate(rate)}</span>
                      <span aria-hidden="true"> · </span>
                      <span>{ride.matchedRules ? 'Matched rules' : 'Below rules'}</span>
                      {ride.source === 'simulated' && (
                        <>
                          <span aria-hidden="true"> · </span>
                          <span>Simulated</span>
                        </>
                      )}
                      <span aria-hidden="true"> · </span>
                      <span className="font-num">{formatTime(ride.createdAt)}</span>
                    </p>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => onToggleOutcome(ride.id)}
                      aria-label={`Mark ride as ${ride.outcome === 'accepted' ? 'skipped' : 'accepted'}`}
                      className="inline-flex items-center gap-1.5 min-h-[44px] px-3 rounded-xl bg-[#181E27] border border-[#222B38] text-xs font-semibold text-[#F3F6FA] hover:bg-[#222B38] whitespace-nowrap cursor-pointer"
                    >
                      <ArrowLeftRight className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{ride.outcome === 'accepted' ? 'Move to skipped' : 'Move to accepted'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteRide(ride.id)}
                      aria-label="Delete ride entry"
                      className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-[#94A3B8] hover:text-[#F43F5E] hover:bg-[#181E27] cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
