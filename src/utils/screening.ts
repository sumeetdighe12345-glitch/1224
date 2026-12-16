import type {
  AndroidExportConfig,
  OfferMix,
  Platform,
  RideRecord,
  ScreeningResult,
  ScreeningSettings,
  SimulatedOffer,
} from '../types';

export const PLATFORMS: Platform[] = ['Uber', 'Ola', 'Rapido', 'Other'];

export const DEFAULT_SETTINGS: ScreeningSettings = {
  enabled: true,
  minFare: 80,
  maxPickupKm: 3.0,
  minFarePerKm: 12,
  soundEnabled: true,
  dailyGoal: 1500,
};

export const DEFAULT_ANDROID_CONFIG: AndroidExportConfig = {
  appLabel: 'SUMYA AUTO ACCEPT',
  packageId: 'com.sumya.autoaccept',
  versionName: '1.0.0',
  versionCode: 1,
  includePersistence: true,
};

const ROUTE_CUES = [
  'Andheri West → BKC',
  'Dadar TT → Lower Parel',
  'Koramangala → Indiranagar',
  'Whitefield → Marathahalli',
  'Hinjewadi Phase 2 → Baner',
  'Shivajinagar → Kothrud',
  'Bandra Station → Juhu',
  'Kharadi → Viman Nagar',
  'Powai Plaza → Saki Naka',
  'Thane West → Mulund',
  'MG Road → Hebbal',
  'Jayanagar → Silk Board',
];

const SIM_PLATFORMS: Platform[] = ['Uber', 'Ola', 'Rapido'];

export function evaluateRide(
  fare: number,
  pickupKm: number,
  tripKm: number,
  settings: ScreeningSettings,
): ScreeningResult {
  const safeFare = Number.isFinite(fare) && fare > 0 ? fare : 0;
  const safePickup = Number.isFinite(pickupKm) && pickupKm >= 0 ? pickupKm : 0;
  const safeTrip = Number.isFinite(tripKm) && tripKm >= 0 ? tripKm : 0;
  const totalKm = roundOne(safePickup + safeTrip);

  const farePerTotalKm = totalKm > 0 && safeFare > 0 ? safeFare / totalKm : null;
  const farePerTripKm = safeTrip > 0 && safeFare > 0 ? safeFare / safeTrip : null;

  const reasons: string[] = [];

  if (safeFare < settings.minFare) {
    reasons.push(`Below min fare (${formatINR(settings.minFare)})`);
  }
  if (safePickup > settings.maxPickupKm) {
    reasons.push(`Pickup exceeds ${formatKm(settings.maxPickupKm)}`);
  }
  if (settings.minFarePerKm > 0) {
    if (farePerTotalKm === null) {
      reasons.push('Add pickup or trip km to verify rate');
    } else if (farePerTotalKm < settings.minFarePerKm) {
      reasons.push(`Below ${formatRate(settings.minFarePerKm)} total`);
    }
  }

  return {
    totalKm,
    farePerTotalKm,
    farePerTripKm,
    passes: reasons.length === 0,
    reasons,
    screeningPaused: !settings.enabled,
  };
}

export function roundOne(value: number): number {
  return Math.round(value * 10) / 10;
}

export function formatINR(amount: number): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: Number.isInteger(safe) ? 0 : 2,
  }).format(safe);
}

export function formatKm(km: number): string {
  const safe = Number.isFinite(km) ? km : 0;
  return `${safe.toFixed(1)} km`;
}

export function formatRate(rate: number | null): string {
  if (rate === null || !Number.isFinite(rate)) return '—';
  return `₹${rate.toFixed(1)}/km`;
}

export function formatTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
}

export function isSameLocalDay(iso: string, ref: Date = new Date()): boolean {
  const d = new Date(iso);
  return (
    d.getFullYear() === ref.getFullYear() &&
    d.getMonth() === ref.getMonth() &&
    d.getDate() === ref.getDate()
  );
}

export function computeShiftStats(rides: RideRecord[]) {
  const accepted = rides.filter((r) => r.outcome === 'accepted');
  const skipped = rides.filter((r) => r.outcome === 'skipped');
  const totalEarnings = accepted.reduce((sum, r) => sum + r.fare, 0);
  const totalAcceptedKm = accepted.reduce((sum, r) => sum + r.pickupKm + r.tripKm, 0);
  const avgFarePerKm = totalAcceptedKm > 0 ? totalEarnings / totalAcceptedKm : null;
  const avgFare = accepted.length > 0 ? totalEarnings / accepted.length : null;
  const matchCount = rides.filter((r) => r.matchedRules).length;
  const matchRate = rides.length > 0 ? Math.round((matchCount / rides.length) * 100) : null;

  return {
    totalRides: rides.length,
    acceptedCount: accepted.length,
    skippedCount: skipped.length,
    totalEarnings,
    totalAcceptedKm: roundOne(totalAcceptedKm),
    avgFarePerKm,
    avgFare,
    matchRate,
  };
}

export function validatePackageId(packageId: string): string | null {
  const trimmed = packageId.trim();
  if (!trimmed) return 'Package ID is required.';
  if (!/^[a-z][a-z0-9_]*(\.[a-z][a-z0-9_]*)+$/.test(trimmed)) {
    return 'Use lowercase dot-separated segments, e.g. com.sumya.autoaccept.';
  }
  return null;
}

function randomBetween(min: number, max: number): number {
  return min + Math.random() * (max - min);
}

export function createSimulatedOffer(
  settings: ScreeningSettings,
  mix: OfferMix,
  counter: number,
  expiresInSec = 10,
): SimulatedOffer {
  const platform = SIM_PLATFORMS[(counter + Math.floor(Math.random() * SIM_PLATFORMS.length)) % SIM_PLATFORMS.length];
  const note = ROUTE_CUES[(counter + Math.floor(Math.random() * ROUTE_CUES.length)) % ROUTE_CUES.length];

  const baseMinFare = Math.max(settings.minFare, 40);
  const baseMaxPickup = Math.max(settings.maxPickupKm, 0.8);
  const baseMinRate = Math.max(settings.minFarePerKm, 8);

  const shouldPass =
    mix === 'high-value'
      ? Math.random() < 0.82
      : mix === 'strict-rejects'
        ? Math.random() < 0.22
        : Math.random() < 0.55;

  let pickupKm: number;
  let tripKm: number;
  let fare: number;

  if (shouldPass) {
    pickupKm = roundOne(randomBetween(0.3, Math.max(0.4, baseMaxPickup * 0.92)));
    tripKm = roundOne(randomBetween(2.2, 11.5));
    const totalKm = pickupKm + tripKm;
    const targetRate = randomBetween(baseMinRate * 1.15, baseMinRate * 1.85);
    fare = Math.round(Math.max(baseMinFare * randomBetween(1.08, 1.9), totalKm * targetRate) / 5) * 5;
  } else {
    const failType = counter % 3;
    if (failType === 0) {
      // Too far pickup
      pickupKm = roundOne(baseMaxPickup + randomBetween(0.6, 3.8));
      tripKm = roundOne(randomBetween(2.0, 7.5));
      fare = Math.round(randomBetween(baseMinFare * 0.9, baseMinFare * 1.6) / 5) * 5;
    } else if (failType === 1) {
      // Below min fare
      pickupKm = roundOne(randomBetween(0.4, baseMaxPickup));
      tripKm = roundOne(randomBetween(1.1, 3.0));
      fare = Math.max(25, Math.round((baseMinFare * randomBetween(0.45, 0.86)) / 5) * 5);
    } else {
      // Low fare per km
      pickupKm = roundOne(randomBetween(Math.max(0.5, baseMaxPickup * 0.5), baseMaxPickup));
      tripKm = roundOne(randomBetween(8.5, 16.0));
      const lowRate = Math.max(5, baseMinRate * randomBetween(0.55, 0.82));
      fare = Math.max(baseMinFare, Math.round(((pickupKm + tripKm) * lowRate) / 5) * 5);
    }
  }

  return {
    id: `sim_${Date.now()}_${counter}`,
    platform,
    fare,
    pickupKm,
    tripKm,
    note,
    createdAt: Date.now(),
    expiresInSec,
  };
}
