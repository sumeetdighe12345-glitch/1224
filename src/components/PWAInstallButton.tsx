import {Download, Share, X} from 'lucide-react';
import {useState} from 'react';
import {usePWAInstall} from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  variant?: 'header' | 'panel';
  onOpenApkFallback?: () => void;
}

export function PWAInstallButton({
  variant = 'header',
  onOpenApkFallback,
}: PWAInstallButtonProps) {
  const {isInstallable, isInstalled, isIOS, install} = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    if (variant === 'panel') {
      return (
        <p className="text-sm text-[#22E584] font-semibold">
          Installed on this device
        </p>
      );
    }
    return null;
  }

  const baseClass =
    variant === 'header'
      ? 'inline-flex items-center justify-center gap-2 min-h-[40px] px-4 py-2 rounded-xl text-sm font-semibold bg-[#22E584] text-[#05130B] hover:bg-[#36ec91] active:scale-[0.98] transition-[transform,background-color] duration-150 whitespace-nowrap shrink-0 cursor-pointer'
      : 'inline-flex items-center justify-center gap-2 w-full sm:w-auto min-h-[48px] px-5 py-3 rounded-xl text-sm font-semibold bg-[#22E584] text-[#05130B] hover:bg-[#36ec91] active:scale-[0.98] transition-[transform,background-color] duration-150 whitespace-nowrap shrink-0 cursor-pointer';

  if (isInstallable) {
    return (
      <button type="button" onClick={() => void install()} className={baseClass}>
        <Download className="w-4 h-4 shrink-0" aria-hidden="true" />
        <span>Install App</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className={baseClass}
        >
          <Share className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>Install on iOS</span>
        </button>

        {showIOSGuide && (
          <div
            className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/70 backdrop-blur-sm p-4"
            role="dialog"
            aria-modal="true"
            aria-labelledby="ios-install-title"
          >
            <div className="w-full max-w-sm rounded-3xl sm:rounded-2xl bg-[#11151B] border border-[#222B38] p-6 animate-sheet-rise">
              <div className="flex items-start justify-between gap-4">
                <h2 id="ios-install-title" className="text-lg font-bold text-[#F3F6FA]">
                  Install on iPhone or iPad
                </h2>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  aria-label="Close install instructions"
                  className="min-h-[40px] min-w-[40px] -mt-1 -mr-2 flex items-center justify-center rounded-xl text-[#94A3B8] hover:text-[#F3F6FA] hover:bg-[#181E27] cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <ol className="mt-4 space-y-3 text-sm text-[#94A3B8] list-decimal list-inside">
                <li>
                  Tap the <span className="text-[#F3F6FA] font-semibold">Share</span> button in Safari.
                </li>
                <li>
                  Scroll down and choose <span className="text-[#F3F6FA] font-semibold">Add to Home Screen</span>.
                </li>
                <li>
                  Tap <span className="text-[#F3F6FA] font-semibold">Add</span> to launch fullscreen offline.
                </li>
              </ol>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="mt-6 w-full min-h-[44px] rounded-xl bg-[#181E27] border border-[#222B38] text-sm font-semibold text-[#F3F6FA] hover:bg-[#222B38] cursor-pointer"
              >
                Done
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  if (variant === 'header' && onOpenApkFallback) {
    return (
      <button type="button" onClick={onOpenApkFallback} className={baseClass}>
        <Download className="w-4 h-4 shrink-0" aria-hidden="true" />
        <span>Get APK</span>
      </button>
    );
  }

  return null;
}
