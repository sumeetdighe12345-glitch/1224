export type Platform = 'Uber' | 'Ola' | 'Rapido' | 'Other';

export type RideOutcome = 'accepted' | 'skipped';

export type RideSource = 'manual' | 'simulated';

export type OfferMix = 'balanced' | 'high-value' | 'strict-rejects';

export type AppView = 'dashboard' | 'history' | 'simulator' | 'apk';

export interface ScreeningSettings {
  enabled: boolean;
  minFare: number;
  maxPickupKm: number;
  minFarePerKm: number;
  soundEnabled: boolean;
  dailyGoal: number;
}

export interface RideInput {
  platform: Platform;
  fare: number;
  pickupKm: number;
  tripKm: number;
  note: string;
}

export interface ScreeningResult {
  totalKm: number;
  farePerTotalKm: number | null;
  farePerTripKm: number | null;
  passes: boolean;
  reasons: string[];
  screeningPaused: boolean;
}

export interface RideRecord {
  id: string;
  createdAt: string;
  platform: Platform;
  fare: number;
  pickupKm: number;
  tripKm: number;
  note: string;
  outcome: RideOutcome;
  source: RideSource;
  matchedRules: boolean;
  failureReasons: string[];
}

export interface SimulatedOffer {
  id: string;
  platform: Platform;
  fare: number;
  pickupKm: number;
  tripKm: number;
  note: string;
  createdAt: number;
  expiresInSec: number;
}

export interface AndroidExportConfig {
  appLabel: string;
  packageId: string;
  versionName: string;
  versionCode: number;
  includePersistence: boolean;
}

export interface ToastMessage {
  id: number;
  text: string;
  tone: 'neutral' | 'success' | 'warning';
}
