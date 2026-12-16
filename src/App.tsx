import {BellRing, Clock, Gauge, Smartphone} from 'lucide-react';
import {useCallback, useEffect, useRef, useState} from 'react';
import {AndroidApkView} from './components/AndroidApkView';
import {DashboardView} from './components/DashboardView';
import {HistoryView} from './components/HistoryView';
import {IncomingRideSheet} from './components/IncomingRideSheet';
import {OfflineIndicator} from './components/OfflineIndicator';
import {PWAInstallButton} from './components/PWAInstallButton';
import {SimulatorView} from './components/SimulatorView';
import {useLocalStorage} from './hooks/useLocalStorage';
import type {
  AndroidExportConfig,
  AppView,
  OfferMix,
  RideInput,
  RideOutcome,
  RideRecord,
  ScreeningSettings,
  SimulatedOffer,
  ToastMessage,
} from './types';
import {playLogBeep, playMatchBeep, playSkipBeep} from './utils/audio';
import {
  createSimulatedOffer,
  DEFAULT_ANDROID_CONFIG,
  DEFAULT_SETTINGS,
  evaluateRide,
  formatINR,
} from './utils/screening';

const NAV_ITEMS: {id: AppView; label: string; shortLabel: string; icon: typeof Gauge}[] = [
  {id: 'dashboard', label: 'Dashboard', shortLabel: 'Home', icon: Gauge},
  {id: 'history', label: 'History', shortLabel: 'History', icon: Clock},
  {id: 'simulator', label: 'Simulator', shortLabel: 'Test', icon: BellRing},
  {id: 'apk', label: 'Android APK', shortLabel: 'APK', icon: Smartphone},
];

export default function App() {
  const [view, setView] = useState<AppView>('dashboard');
  const [settings, setSettings] = useLocalStorage<ScreeningSettings>(
    'sumya.settings.v1',
    DEFAULT_SETTINGS,
  );
  const [rides, setRides] = useLocalStorage<RideRecord[]>('sumya.rides.v1', []);
  const [androidConfig, setAndroidConfig] = useLocalStorage<AndroidExportConfig>(
    'sumya.androidConfig.v1',
    DEFAULT_ANDROID_CONFIG,
  );

  const [activeOffer, setActiveOffer] = useState<SimulatedOffer | null>(null);
  const [isStreaming, setIsStreaming] = useState(false);
  const [intervalSec, setIntervalSec] = useState(6);
  const [offerMix, setOfferMix] = useState<OfferMix>('balanced');
  const [autoLogQualifying, setAutoLogQualifying] = useState(false);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const simCounterRef = useRef(0);
  const toastTimerRef = useRef<number | null>(null);
  const settingsRef = useRef(settings);
  const autoLogRef = useRef(autoLogQualifying);
  const offerMixRef = useRef(offerMix);

  useEffect(() => {
    settingsRef.current = settings;
  }, [settings]);

  useEffect(() => {
    autoLogRef.current = autoLogQualifying;
  }, [autoLogQualifying]);

  useEffect(() => {
    offerMixRef.current = offerMix;
  }, [offerMix]);

  const showToast = useCallback((text: string, tone: ToastMessage['tone'] = 'neutral') => {
    setToast({id: Date.now(), text, tone});
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
      toastTimerRef.current = null;
    }, 2600);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  const updateSettings = useCallback(
    (patch: Partial<ScreeningSettings>) => {
      setSettings((prev) => ({...prev, ...patch}));
    },
    [setSettings],
  );

  const updateAndroidConfig = useCallback(
    (patch: Partial<AndroidExportConfig>) => {
      setAndroidConfig((prev) => ({...prev, ...patch}));
    },
    [setAndroidConfig],
  );

  const recordRide = useCallback(
    (input: RideInput, outcome: RideOutcome, source: 'manual' | 'simulated') => {
      const currentSettings = settingsRef.current;
      const result = evaluateRide(input.fare, input.pickupKm, input.tripKm, currentSettings);
      const entry: RideRecord = {
        id: `ride_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        createdAt: new Date().toISOString(),
        platform: input.platform,
        fare: input.fare,
        pickupKm: input.pickupKm,
        tripKm: input.tripKm,
        note: input.note,
        outcome,
        source,
        matchedRules: result.passes,
        failureReasons: result.reasons,
      };
      setRides((prev) => [entry, ...prev].slice(0, 500));
      return entry;
    },
    [setRides],
  );

  const handleLogManualRide = useCallback(
    (input: RideInput, outcome: RideOutcome) => {
      recordRide(input, outcome, 'manual');
      playLogBeep(settingsRef.current.soundEnabled);
      showToast(
        outcome === 'accepted'
          ? `Logged accepted ${input.platform} ride (${formatINR(input.fare)})`
          : `Logged skipped ${input.platform} ride (${formatINR(input.fare)})`,
        outcome === 'accepted' ? 'success' : 'neutral',
      );
    },
    [recordRide, showToast],
  );

  const handleCheckAndBeep = useCallback(
    (passes: boolean) => {
      if (!settingsRef.current.enabled) {
        showToast('Screening is paused — turn it On to enforce rules.', 'warning');
        return;
      }
      if (passes) {
        playMatchBeep(settingsRef.current.soundEnabled);
        showToast('Offer meets all active screening rules.', 'success');
      } else {
        playSkipBeep(settingsRef.current.soundEnabled);
        showToast('Offer is below your active screening rules.', 'neutral');
      }
    },
    [showToast],
  );

  const handleTestBeep = useCallback(() => {
    playMatchBeep(true);
    if (!settingsRef.current.soundEnabled) {
      showToast('Test tone played (alerts are currently muted).', 'warning');
    } else {
      showToast('Match notification beep played.', 'success');
    }
  }, [showToast]);

  const emitSimulatedOffer = useCallback(() => {
    simCounterRef.current += 1;
    const currentSettings = settingsRef.current;
    const offer = createSimulatedOffer(currentSettings, offerMixRef.current, simCounterRef.current, 10);
    const result = evaluateRide(offer.fare, offer.pickupKm, offer.tripKm, currentSettings);

    if (currentSettings.enabled && result.passes) {
      playMatchBeep(currentSettings.soundEnabled);
      if (autoLogRef.current) {
        recordRide(
          {
            platform: offer.platform,
            fare: offer.fare,
            pickupKm: offer.pickupKm,
            tripKm: offer.tripKm,
            note: offer.note,
          },
          'accepted',
          'simulated',
        );
        showToast(
          `Auto-logged test ${offer.platform} ride (${formatINR(offer.fare)})`,
          'success',
        );
        return;
      }
    } else if (currentSettings.enabled && !result.passes) {
      playSkipBeep(currentSettings.soundEnabled);
    }

    setActiveOffer(offer);
  }, [recordRide, showToast]);

  // Auto-dismiss expired simulated offers
  useEffect(() => {
    if (!activeOffer) return;
    const remainingMs = Math.max(0, activeOffer.createdAt + activeOffer.expiresInSec * 1000 - Date.now());
    const timer = window.setTimeout(() => {
      setActiveOffer((current) => (current?.id === activeOffer.id ? null : current));
    }, remainingMs);
    return () => window.clearTimeout(timer);
  }, [activeOffer]);

  // Timed simulator stream
  useEffect(() => {
    if (!isStreaming) return;
    const timer = window.setInterval(() => {
      emitSimulatedOffer();
    }, intervalSec * 1000);
    return () => window.clearInterval(timer);
  }, [isStreaming, intervalSec, emitSimulatedOffer]);

  const handleToggleStream = () => {
    setIsStreaming((prev) => {
      const next = !prev;
      if (next) {
        emitSimulatedOffer();
      }
      return next;
    });
  };

  const handleAcceptOffer = (offer: SimulatedOffer) => {
    recordRide(
      {
        platform: offer.platform,
        fare: offer.fare,
        pickupKm: offer.pickupKm,
        tripKm: offer.tripKm,
        note: offer.note,
      },
      'accepted',
      'simulated',
    );
    setActiveOffer(null);
    playLogBeep(settings.soundEnabled);
    showToast(`Accepted test ${offer.platform} ride (${formatINR(offer.fare)})`, 'success');
  };

  const handleSkipOffer = (offer: SimulatedOffer) => {
    recordRide(
      {
        platform: offer.platform,
        fare: offer.fare,
        pickupKm: offer.pickupKm,
        tripKm: offer.tripKm,
        note: offer.note,
      },
      'skipped',
      'simulated',
    );
    setActiveOffer(null);
    showToast(`Skipped test ${offer.platform} ride`, 'neutral');
  };

  const handleToggleOutcome = (id: string) => {
    setRides((prev) =>
      prev.map((item) =>
        item.id === id
          ? {...item, outcome: item.outcome === 'accepted' ? 'skipped' : 'accepted'}
          : item,
      ),
    );
  };

  const handleDeleteRide = (id: string) => {
    setRides((prev) => prev.filter((item) => item.id !== id));
    showToast('Ride entry removed.', 'neutral');
  };

  const handleClearRides = () => {
    setRides([]);
    showToast('Ride history cleared.', 'neutral');
  };

  const handleClearSimulated = () => {
    setRides((prev) => prev.filter((item) => item.source !== 'simulated'));
    showToast('Simulated test rides cleared.', 'neutral');
  };

  return (
    <div className="min-h-dvh flex flex-col bg-[#090B0E] text-[#F3F6FA]">
      {/* Desktop 3-Zone Sticky Header / Mobile Compact Non-Sticky Top Bar */}
      <header className="md:sticky md:top-0 z-30 bg-[#090B0E]/92 md:backdrop-blur-md border-b border-[#222B38]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-14 md:h-16 flex items-center justify-between gap-8">
          <button
            type="button"
            onClick={() => setView('dashboard')}
            className="font-display text-base sm:text-lg font-bold tracking-tight text-[#F3F6FA] whitespace-nowrap shrink-0 cursor-pointer"
          >
            SUMYA AUTO ACCEPT
          </button>

          <nav aria-label="Primary navigation" className="hidden md:flex items-center gap-7">
            {NAV_ITEMS.map((item) => {
              const active = view === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setView(item.id)}
                  aria-current={active ? 'page' : undefined}
                  className={`py-1 text-sm font-semibold transition-colors whitespace-nowrap shrink-0 border-b-2 cursor-pointer ${
                    active
                      ? 'text-[#F3F6FA] border-[#22E584]'
                      : 'text-[#94A3B8] border-transparent hover:text-[#F3F6FA]'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          <div className="shrink-0">
            <PWAInstallButton
              variant="header"
              onOpenApkFallback={() => setView('apk')}
            />
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 pb-24 md:py-8 md:pb-12">
        {view === 'dashboard' && (
          <DashboardView
            settings={settings}
            rides={rides}
            onUpdateSettings={updateSettings}
            onLogRide={handleLogManualRide}
            onCheckAndBeep={handleCheckAndBeep}
            onTestBeep={handleTestBeep}
            onTriggerSimOffer={emitSimulatedOffer}
            onNavigate={setView}
          />
        )}

        {view === 'history' && (
          <HistoryView
            rides={rides}
            onToggleOutcome={handleToggleOutcome}
            onDeleteRide={handleDeleteRide}
            onClearRides={handleClearRides}
            onTriggerSimOffer={emitSimulatedOffer}
            onNavigate={setView}
          />
        )}

        {view === 'simulator' && (
          <SimulatorView
            settings={settings}
            rides={rides}
            isStreaming={isStreaming}
            intervalSec={intervalSec}
            offerMix={offerMix}
            autoLogQualifying={autoLogQualifying}
            onTriggerOnce={emitSimulatedOffer}
            onToggleStream={handleToggleStream}
            onChangeInterval={setIntervalSec}
            onChangeMix={setOfferMix}
            onToggleAutoLog={() => setAutoLogQualifying((prev) => !prev)}
            onClearSimulated={handleClearSimulated}
          />
        )}

        {view === 'apk' && (
          <AndroidApkView
            config={androidConfig}
            settings={settings}
            onUpdateConfig={updateAndroidConfig}
            onDownloaded={(filename) => showToast(`Downloaded ${filename}`, 'success')}
          />
        )}
      </main>

      {/* Quiet Compliance Footer */}
      <footer className="border-t border-[#222B38] mb-14 md:mb-0">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-[#94A3B8]">
          <p>
            Local fare and pickup-distance screening only. Does not automatically accept rides in
            Uber, Ola, Rapido, or other third-party apps.
          </p>
          <p className="whitespace-nowrap shrink-0">Stored on this device</p>
        </div>
      </footer>

      {/* Mobile Fixed Bottom Tab Bar (56px = <= 8.4% of 667px viewport, under 15% sticky cap) */}
      <nav
        aria-label="Mobile navigation"
        className="md:hidden fixed bottom-0 left-0 right-0 z-30 bg-[#090B0E]/95 backdrop-blur-md border-t border-[#222B38] pb-safe"
      >
        <div className="grid grid-cols-4 h-14">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = view === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setView(item.id)}
                aria-current={active ? 'page' : undefined}
                className={`min-h-[44px] flex flex-col items-center justify-center gap-0.5 text-[11px] font-semibold transition-colors cursor-pointer ${
                  active ? 'text-[#22E584]' : 'text-[#94A3B8] hover:text-[#F3F6FA]'
                }`}
              >
                <Icon className="w-5 h-5" aria-hidden="true" />
                <span className="whitespace-nowrap leading-none">{item.shortLabel}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Incoming Simulated Ride Alert */}
      <IncomingRideSheet
        offer={activeOffer}
        settings={settings}
        onAccept={handleAcceptOffer}
        onSkip={handleSkipOffer}
        onDismiss={() => setActiveOffer(null)}
      />

      {/* Toast Feedback */}
      {toast && (
        <div
          key={toast.id}
          role="status"
          aria-live="polite"
          className={`fixed bottom-18 md:bottom-6 left-1/2 -translate-x-1/2 z-40 rounded-xl bg-[#11151B] border px-4 py-2.5 text-xs font-semibold shadow-xl max-w-[calc(100vw-2rem)] truncate animate-toast-in ${
            toast.tone === 'success'
              ? 'border-[#22E584]/60 text-[#22E584]'
              : toast.tone === 'warning'
                ? 'border-[#F59E0B]/60 text-[#F59E0B]'
                : 'border-[#222B38] text-[#F3F6FA]'
          }`}
        >
          {toast.text}
        </div>
      )}

      <OfflineIndicator />
    </div>
  );
}
