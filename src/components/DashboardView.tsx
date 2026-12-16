import {
  AlertTriangle,
  ArrowRight,
  BellRing,
  CheckCircle2,
  Play,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {useState} from 'react';
import type {
  AppView,
  Platform,
  RideInput,
  RideOutcome,
  RideRecord,
  ScreeningSettings,
} from '../types';
import {
  evaluateRide,
  formatINR,
  formatKm,
  formatRate,
  formatTime,
  PLATFORMS,
} from '../utils/screening';
import {DailyGoalCard} from './DailyGoalCard';

interface DashboardViewProps {
  settings: ScreeningSettings;
  rides: RideRecord[];
  onUpdateSettings: (patch: Partial<ScreeningSettings>) => void;
  onLogRide: (input: RideInput, outcome: RideOutcome) => void;
  onCheckAndBeep: (passes: boolean) => void;
  onTestBeep: () => void;
  onTriggerSimOffer: () => void;
  onNavigate: (view: AppView) => void;
}

export function DashboardView({
  settings,
  rides,
  onUpdateSettings,
  onLogRide,
  onCheckAndBeep,
  onTestBeep,
  onTriggerSimOffer,
  onNavigate,
}: DashboardViewProps) {
  const [platform, setPlatform] = useState<Platform>('Uber');
  const [fareText, setFareText] = useState('');
  const [pickupText, setPickupText] = useState('');
  const [tripText, setTripText] = useState('');
  const [note, setNote] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  const fare = Number(fareText);
  const pickupKm = Number(pickupText);
  const tripKm = Number(tripText);
  const hasFare = fareText.trim() !== '' && Number.isFinite(fare) && fare > 0;
  const safePickup = pickupText.trim() !== '' && Number.isFinite(pickupKm) && pickupKm >= 0 ? pickupKm : 0;
  const safeTrip = tripText.trim() !== '' && Number.isFinite(tripKm) && tripKm >= 0 ? tripKm : 0;

  const liveResult = hasFare ? evaluateRide(fare, safePickup, safeTrip, settings) : null;
  const recentRides = rides.slice(0, 4);

  const handleRuleChange = (field: 'minFare' | 'maxPickupKm' | 'minFarePerKm', raw: string) => {
    if (raw.trim() === '') {
      onUpdateSettings({[field]: 0});
      return;
    }
    const parsed = Number(raw);
    if (Number.isFinite(parsed) && parsed >= 0) {
      onUpdateSettings({[field]: parsed});
    }
  };

  const handleSubmit = (outcome: RideOutcome) => {
    if (!hasFare) {
      setFormError('Enter a fare amount greater than ₹0 before logging.');
      return;
    }
    setFormError(null);
    onLogRide(
      {
        platform,
        fare,
        pickupKm: safePickup,
        tripKm: safeTrip,
        note: note.trim(),
      },
      outcome,
    );
    setFareText('');
    setPickupText('');
    setTripText('');
    setNote('');
  };

  const handleCheck = () => {
    if (!hasFare || !liveResult) {
      setFormError('Enter a fare amount to run a rule check.');
      return;
    }
    setFormError(null);
    onCheckAndBeep(liveResult.passes);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Primary Column: Master Screening Control + Quick Ride Entry */}
      <div className="lg:col-span-7 space-y-6">
        <section
          aria-labelledby="screening-control-heading"
          className="rounded-2xl bg-[#11151B] border border-[#222B38] p-5 sm:p-6"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="min-w-0">
              <h1
                id="screening-control-heading"
                className="text-2xl sm:text-3xl font-bold text-[#F3F6FA] tracking-tight"
              >
                {settings.enabled ? 'Screening On' : 'Screening Off'}
              </h1>
              <p className="mt-1 text-sm text-[#94A3B8]">
                {settings.enabled
                  ? 'Evaluating entries and test alerts against your rules below.'
                  : 'Rule verdicts are paused. Manual logging still works.'}
              </p>
            </div>

            <button
              type="button"
              role="switch"
              aria-checked={settings.enabled}
              aria-label="Toggle local ride screening"
              onClick={() => onUpdateSettings({enabled: !settings.enabled})}
              className={`inline-flex items-center justify-between gap-4 min-h-[52px] min-w-[160px] px-4 rounded-2xl border text-sm font-semibold transition-[background-color,border-color,box-shadow,transform] duration-150 active:scale-[0.98] whitespace-nowrap shrink-0 cursor-pointer ${
                settings.enabled
                  ? 'bg-[#22E584] border-[#22E584] text-[#05130B] neon-active-glow'
                  : 'bg-[#181E27] border-[#222B38] text-[#F3F6FA] hover:border-[#94A3B8]/50'
              }`}
            >
              <span>{settings.enabled ? 'Turn Off' : 'Turn On'}</span>
              <span
                className={`w-10 h-6 rounded-full p-1 flex items-center transition-colors ${
                  settings.enabled ? 'bg-[#05130B]/25 justify-end' : 'bg-[#090B0E] justify-start'
                }`}
                aria-hidden="true"
              >
                <span
                  className={`w-4 h-4 rounded-full transition-colors ${
                    settings.enabled ? 'bg-[#05130B]' : 'bg-[#94A3B8]'
                  }`}
                />
              </span>
            </button>
          </div>

          <div className="mt-6 pt-5 border-t border-[#222B38] grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label
                htmlFor="rule-min-fare"
                className="block text-xs font-semibold text-[#94A3B8] mb-1.5"
              >
                Minimum fare (₹)
              </label>
              <input
                id="rule-min-fare"
                type="number"
                min={0}
                step={5}
                value={settings.minFare === 0 ? '' : settings.minFare}
                placeholder="0"
                onChange={(e) => handleRuleChange('minFare', e.target.value)}
                className="w-full min-h-[48px] rounded-xl bg-[#181E27] border border-[#222B38] px-3.5 text-base font-num text-[#F3F6FA] placeholder:text-[#94A3B8]/50 focus:border-[#22E584]"
              />
            </div>

            <div>
              <label
                htmlFor="rule-max-pickup"
                className="block text-xs font-semibold text-[#94A3B8] mb-1.5"
              >
                Max pickup (km)
              </label>
              <input
                id="rule-max-pickup"
                type="number"
                min={0}
                step={0.5}
                value={settings.maxPickupKm === 0 ? '' : settings.maxPickupKm}
                placeholder="0.0"
                onChange={(e) => handleRuleChange('maxPickupKm', e.target.value)}
                className="w-full min-h-[48px] rounded-xl bg-[#181E27] border border-[#222B38] px-3.5 text-base font-num text-[#F3F6FA] placeholder:text-[#94A3B8]/50 focus:border-[#22E584]"
              />
            </div>

            <div>
              <label
                htmlFor="rule-min-rate"
                className="block text-xs font-semibold text-[#94A3B8] mb-1.5"
              >
                Min rate (₹/km)
              </label>
              <input
                id="rule-min-rate"
                type="number"
                min={0}
                step={1}
                value={settings.minFarePerKm === 0 ? '' : settings.minFarePerKm}
                placeholder="Off"
                onChange={(e) => handleRuleChange('minFarePerKm', e.target.value)}
                className="w-full min-h-[48px] rounded-xl bg-[#181E27] border border-[#222B38] px-3.5 text-base font-num text-[#F3F6FA] placeholder:text-[#94A3B8]/50 focus:border-[#22E584]"
              />
            </div>
          </div>

          <div className="mt-4 pt-4 border-t border-[#222B38] flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => onUpdateSettings({soundEnabled: !settings.soundEnabled})}
              aria-pressed={settings.soundEnabled}
              className="inline-flex items-center gap-2 min-h-[44px] px-3 rounded-xl text-sm text-[#F3F6FA] hover:bg-[#181E27] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {settings.soundEnabled ? (
                <Volume2 className="w-4 h-4 text-[#22E584]" aria-hidden="true" />
              ) : (
                <VolumeX className="w-4 h-4 text-[#94A3B8]" aria-hidden="true" />
              )}
              <span>{settings.soundEnabled ? 'Alert beep on' : 'Alert beep muted'}</span>
            </button>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onTestBeep}
                className="inline-flex items-center gap-1.5 min-h-[44px] px-3.5 rounded-xl bg-[#181E27] border border-[#222B38] text-xs font-semibold text-[#F3F6FA] hover:bg-[#222B38] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <BellRing className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Test beep</span>
              </button>
              <button
                type="button"
                onClick={onTriggerSimOffer}
                className="inline-flex items-center gap-1.5 min-h-[44px] px-3.5 rounded-xl bg-[#181E27] border border-[#222B38] text-xs font-semibold text-[#22E584] hover:bg-[#222B38] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Play className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Simulate ride</span>
              </button>
            </div>
          </div>
        </section>

        <section
          aria-labelledby="quick-entry-heading"
          className="rounded-2xl bg-[#11151B] border border-[#222B38] p-5 sm:p-6"
        >
          <div className="flex items-baseline justify-between gap-3">
            <h2 id="quick-entry-heading" className="text-lg font-bold text-[#F3F6FA]">
              Quick Ride Entry
            </h2>
            <span className="text-xs text-[#94A3B8]">Rate uses pickup + trip km</span>
          </div>

          <div
            role="group"
            aria-label="Select ride platform"
            className="mt-4 grid grid-cols-4 gap-1 p-1 rounded-xl bg-[#090B0E] border border-[#222B38]"
          >
            {PLATFORMS.map((item) => {
              const active = platform === item;
              return (
                <button
                  key={item}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setPlatform(item)}
                  className={`min-h-[44px] rounded-lg text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                    active
                      ? 'bg-[#181E27] text-[#F3F6FA] border border-[#222B38]'
                      : 'text-[#94A3B8] hover:text-[#F3F6FA]'
                  }`}
                >
                  {item}
                </button>
              );
            })}
          </div>

          <div className="mt-4 grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label
                htmlFor="entry-fare"
                className="block text-xs font-semibold text-[#94A3B8] mb-1.5"
              >
                Fare (₹)
              </label>
              <input
                id="entry-fare"
                type="number"
                min={0}
                step={5}
                inputMode="decimal"
                placeholder="185"
                value={fareText}
                onChange={(e) => {
                  setFareText(e.target.value);
                  if (formError) setFormError(null);
                }}
                className="w-full min-h-[48px] rounded-xl bg-[#181E27] border border-[#222B38] px-3.5 text-base font-num text-[#F3F6FA] placeholder:text-[#94A3B8]/50 focus:border-[#22E584]"
              />
            </div>

            <div>
              <label
                htmlFor="entry-pickup"
                className="block text-xs font-semibold text-[#94A3B8] mb-1.5"
              >
                Pickup distance (km)
              </label>
              <input
                id="entry-pickup"
                type="number"
                min={0}
                step={0.1}
                inputMode="decimal"
                placeholder="1.4"
                value={pickupText}
                onChange={(e) => setPickupText(e.target.value)}
                className="w-full min-h-[48px] rounded-xl bg-[#181E27] border border-[#222B38] px-3.5 text-base font-num text-[#F3F6FA] placeholder:text-[#94A3B8]/50 focus:border-[#22E584]"
              />
            </div>

            <div>
              <label
                htmlFor="entry-trip"
                className="block text-xs font-semibold text-[#94A3B8] mb-1.5"
              >
                Trip distance (km)
              </label>
              <input
                id="entry-trip"
                type="number"
                min={0}
                step={0.1}
                inputMode="decimal"
                placeholder="6.8"
                value={tripText}
                onChange={(e) => setTripText(e.target.value)}
                className="w-full min-h-[48px] rounded-xl bg-[#181E27] border border-[#222B38] px-3.5 text-base font-num text-[#F3F6FA] placeholder:text-[#94A3B8]/50 focus:border-[#22E584]"
              />
            </div>
          </div>

          <div className="mt-4">
            <label
              htmlFor="entry-note"
              className="block text-xs font-semibold text-[#94A3B8] mb-1.5"
            >
              Route note (optional)
            </label>
            <input
              id="entry-note"
              type="text"
              maxLength={64}
              placeholder="e.g. Andheri West to BKC"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              className="w-full min-h-[48px] rounded-xl bg-[#181E27] border border-[#222B38] px-3.5 text-sm text-[#F3F6FA] placeholder:text-[#94A3B8]/50 focus:border-[#22E584]"
            />
          </div>

          {/* Live Calculation & Verdict Strip */}
          <div className="mt-5 pt-4 border-t border-[#222B38]">
            {formError ? (
              <p role="alert" className="text-sm text-[#F43F5E] font-semibold">
                {formError}
              </p>
            ) : liveResult ? (
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="flex items-start gap-2 min-w-0">
                  {liveResult.screeningPaused ? (
                    <AlertTriangle className="w-4 h-4 text-[#F59E0B] shrink-0 mt-0.5" aria-hidden="true" />
                  ) : liveResult.passes ? (
                    <CheckCircle2 className="w-4 h-4 text-[#22E584] shrink-0 mt-0.5" aria-hidden="true" />
                  ) : (
                    <AlertTriangle className="w-4 h-4 text-[#F43F5E] shrink-0 mt-0.5" aria-hidden="true" />
                  )}
                  <div className="min-w-0">
                    <p
                      className={`text-sm font-semibold ${
                        liveResult.screeningPaused
                          ? 'text-[#F59E0B]'
                          : liveResult.passes
                            ? 'text-[#22E584]'
                            : 'text-[#F43F5E]'
                      }`}
                    >
                      {liveResult.screeningPaused
                        ? 'Screening paused'
                        : liveResult.passes
                          ? 'Meets your rules'
                          : 'Below your rules'}
                    </p>
                    {liveResult.reasons.length > 0 && (
                      <p className="text-xs text-[#94A3B8] mt-0.5">
                        {liveResult.reasons.join(' · ')}
                      </p>
                    )}
                  </div>
                </div>

                <div className="font-num text-xs text-[#94A3B8] shrink-0">
                  <span className="text-sm font-semibold text-[#F3F6FA]">
                    {formatRate(liveResult.farePerTotalKm)}
                  </span>{' '}
                  total
                  {liveResult.farePerTripKm !== null && safePickup > 0 && (
                    <span> · {formatRate(liveResult.farePerTripKm)} trip</span>
                  )}
                </div>
              </div>
            ) : (
              <p className="text-sm text-[#94A3B8]">
                Enter fare and distance to preview ₹/km and rule status before logging.
              </p>
            )}
          </div>

          <div className="mt-4 grid grid-cols-1 sm:grid-cols-3 gap-3">
            <button
              type="button"
              onClick={handleCheck}
              className="min-h-[48px] rounded-xl bg-[#181E27] border border-[#222B38] text-sm font-semibold text-[#F3F6FA] hover:bg-[#222B38] active:scale-[0.98] transition-[transform,background-color] duration-150 whitespace-nowrap cursor-pointer"
            >
              Check &amp; Beep
            </button>
            <button
              type="button"
              onClick={() => handleSubmit('skipped')}
              className="min-h-[48px] rounded-xl bg-[#181E27] border border-[#222B38] text-sm font-semibold text-[#F43F5E] hover:bg-[#222B38] active:scale-[0.98] transition-[transform,background-color] duration-150 whitespace-nowrap cursor-pointer"
            >
              Log Skipped
            </button>
            <button
              type="button"
              onClick={() => handleSubmit('accepted')}
              className="min-h-[48px] rounded-xl bg-[#22E584] text-sm font-semibold text-[#05130B] hover:bg-[#36ec91] active:scale-[0.98] transition-[transform,background-color] duration-150 whitespace-nowrap cursor-pointer"
            >
              Log Accepted
            </button>
          </div>
        </section>
      </div>

      {/* Secondary Column: Daily Goal + Recent Rides */}
      <div className="lg:col-span-5 space-y-6">
        <DailyGoalCard
          rides={rides}
          dailyGoal={settings.dailyGoal}
          onUpdateGoal={(dailyGoal) => onUpdateSettings({dailyGoal})}
        />

        <section
          aria-labelledby="recent-rides-heading"
          className="rounded-2xl bg-[#11151B] border border-[#222B38] p-5 sm:p-6"
        >
          <div className="flex items-center justify-between gap-3">
            <h2 id="recent-rides-heading" className="text-lg font-bold text-[#F3F6FA]">
              Recent Rides
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('history')}
              className="inline-flex items-center gap-1 min-h-[40px] px-2.5 rounded-xl text-xs font-semibold text-[#94A3B8] hover:text-[#F3F6FA] hover:bg-[#181E27] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>View all</span>
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>

          {recentRides.length === 0 ? (
            <div className="mt-5 pt-5 border-t border-[#222B38] text-center py-6">
              <p className="text-sm text-[#F3F6FA] font-semibold">No rides logged yet</p>
              <p className="mt-1 text-xs text-[#94A3B8] max-w-xs mx-auto">
                Log a ride manually on the left or run a simulated test offer to verify your rules.
              </p>
              <button
                type="button"
                onClick={onTriggerSimOffer}
                className="mt-4 inline-flex items-center gap-2 min-h-[44px] px-4 rounded-xl bg-[#181E27] border border-[#222B38] text-xs font-semibold text-[#22E584] hover:bg-[#222B38] cursor-pointer"
              >
                <Play className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Send test ride</span>
              </button>
            </div>
          ) : (
            <ul className="mt-4 divide-y divide-[#222B38] border-t border-[#222B38]">
              {recentRides.map((ride) => {
                const totalKm = ride.pickupKm + ride.tripKm;
                const rate = totalKm > 0 ? ride.fare / totalKm : null;
                return (
                  <li key={ride.id} className="py-3.5 flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-[#F3F6FA] truncate">
                        {ride.note || `${ride.platform} ride`}
                      </p>
                      <p className="mt-0.5 text-xs text-[#94A3B8] truncate">
                        <span>{ride.platform}</span>
                        <span aria-hidden="true"> · </span>
                        <span className="font-num">{formatKm(ride.pickupKm)} pickup</span>
                        {ride.tripKm > 0 && (
                          <>
                            <span aria-hidden="true"> · </span>
                            <span className="font-num">{formatRate(rate)}</span>
                          </>
                        )}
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
