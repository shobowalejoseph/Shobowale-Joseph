import { Download, Share, X } from 'lucide-react';
import { useState } from 'react';
import { usePWAInstall } from '../lib/usePWAInstall';

interface PWAInstallButtonProps {
  variant?: 'topbar' | 'mobile' | 'footer';
}

export function PWAInstallButton({ variant = 'topbar' }: PWAInstallButtonProps) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  const canShowNative = isInstallable;
  const canShowIOS = !canShowNative && isIOS;

  if (!canShowNative && !canShowIOS) {
    return null;
  }

  const handleClick = () => {
    if (canShowNative) {
      void install();
    } else if (canShowIOS) {
      setShowIOSGuide(true);
    }
  };

  const buttonClass =
    variant === 'mobile'
      ? 'w-full px-3.5 py-2.5 text-sm font-semibold rounded-lg bg-[#0B2246] hover:bg-[#1D4ED8] text-white inline-flex items-center justify-center gap-2 transition-colors cursor-pointer'
      : variant === 'footer'
        ? 'inline-flex items-center gap-1.5 text-white hover:text-[#93C5FD] cursor-pointer transition-colors font-medium'
        : 'inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-[#1D4ED8] hover:bg-[#2563EB] text-white text-[11px] font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors';

  return (
    <>
      <button type="button" onClick={handleClick} className={buttonClass}>
        <Download className="w-3.5 h-3.5 shrink-0" />
        <span>Install App</span>
      </button>

      {showIOSGuide && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="ios-install-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B2246]/60 backdrop-blur-sm p-4"
        >
          <div className="w-full max-w-sm rounded-xl bg-white border border-[#CBD9EC] p-6 shadow-2xl text-[#0B2246]">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 id="ios-install-title" className="font-display text-lg font-bold text-[#0B2246]">
                  Install Adeola Technologies App
                </h3>
                <p className="mt-1 text-xs text-[#3A547A]">
                  Add Adeola Technologies to your iPhone or iPad home screen for quick app access.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                aria-label="Close install guide"
                className="p-1 rounded-md text-[#3A547A] hover:bg-[#EFF5FC] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <ol className="mt-4 space-y-2.5 text-sm text-[#24416B]">
              <li className="flex items-center gap-2.5">
                <span className="h-6 w-6 rounded-full bg-[#EFF5FC] border border-[#CBD9EC] text-[#1D4ED8] text-xs font-bold flex items-center justify-center shrink-0">
                  1
                </span>
                <span>
                  Tap the <strong className="text-[#0B2246]">Share</strong> button{' '}
                  <Share className="inline w-3.5 h-3.5 text-[#1D4ED8] -mt-0.5" /> in Safari.
                </span>
              </li>
              <li className="flex items-center gap-2.5">
                <span className="h-6 w-6 rounded-full bg-[#EFF5FC] border border-[#CBD9EC] text-[#1D4ED8] text-xs font-bold flex items-center justify-center shrink-0">
                  2
                </span>
                <span>
                  Scroll down and tap <strong className="text-[#0B2246]">Add to Home Screen</strong>.
                </span>
              </li>
              <li className="flex items-center gap-2.5">
                <span className="h-6 w-6 rounded-full bg-[#EFF5FC] border border-[#CBD9EC] text-[#1D4ED8] text-xs font-bold flex items-center justify-center shrink-0">
                  3
                </span>
                <span>
                  Tap <strong className="text-[#0B2246]">Add</strong> to launch Adeola Technologies like an app.
                </span>
              </li>
            </ol>

            <button
              type="button"
              onClick={() => setShowIOSGuide(false)}
              className="mt-5 w-full rounded-lg bg-[#1D4ED8] hover:bg-[#1E40AF] py-2.5 text-sm font-medium text-white cursor-pointer transition-colors"
            >
              Got it
            </button>
          </div>
        </div>
      )}
    </>
  );
}
