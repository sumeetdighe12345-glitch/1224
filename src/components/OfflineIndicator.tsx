import {WifiOff} from 'lucide-react';
import {useOnlineStatus} from '../hooks/useOnlineStatus';

export function OfflineIndicator() {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-18 left-4 md:bottom-5 md:left-5 z-40 inline-flex items-center gap-2 rounded-xl bg-[#11151B] border border-[#F59E0B]/60 px-3.5 py-2 text-xs font-semibold text-[#F59E0B] animate-toast-in"
    >
      <WifiOff className="w-4 h-4 shrink-0" aria-hidden="true" />
      <span>Offline mode — data saved locally</span>
    </div>
  );
}
