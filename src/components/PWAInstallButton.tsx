import {Download, Share, X} from 'lucide-react';
import {useState} from 'react';
import {usePWAInstall} from '../hooks/usePWAInstall';

export function PWAInstallButton() {
  const {isInstallable, isInstalled, isIOS, install} = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={() => void install()}
        aria-label="Install Monolith Audio app"
        className="min-h-[38px] px-3.5 py-1.5 inline-flex items-center gap-1.5 rounded-full bg-[#E11D38] dark:bg-[#FF3B4E] text-white text-xs font-semibold hover:opacity-90 transition-opacity whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF3B4E]"
      >
        <Download size={14} strokeWidth={2.2} />
        <span>Install</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          aria-label="Install app on iOS"
          className="min-h-[38px] px-3 py-1.5 inline-flex items-center gap-1.5 rounded-full bg-neutral-200 dark:bg-[#1B1B22] border border-black/8 dark:border-white/10 text-xs font-medium text-neutral-800 dark:text-[#F4F4F6] hover:bg-neutral-300/70 dark:hover:bg-[#23232C] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF3B4E]"
        >
          <Download size={14} />
          <span>Install</span>
        </button>

        {showIOSGuide && (
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="ios-install-title"
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm"
          >
            <div className="w-full max-w-sm rounded-3xl bg-white dark:bg-[#141418] border border-black/10 dark:border-white/10 p-5 shadow-2xl space-y-4">
              <div className="flex items-center justify-between">
                <h2
                  id="ios-install-title"
                  className="text-base font-semibold text-neutral-900 dark:text-[#F4F4F6]"
                >
                  Install on iPhone or iPad
                </h2>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  aria-label="Close instructions"
                  className="min-h-[40px] min-w-[40px] -mr-2 flex items-center justify-center rounded-full text-neutral-500 hover:text-neutral-900 dark:hover:text-white"
                >
                  <X size={18} />
                </button>
              </div>

              <ol className="space-y-2.5 text-sm text-neutral-600 dark:text-[#9A9AA6]">
                <li className="flex items-center gap-2.5">
                  <span className="w-6 h-6 rounded-full bg-neutral-100 dark:bg-white/8 text-neutral-900 dark:text-white text-xs font-semibold flex items-center justify-center shrink-0">
                    1
                  </span>
                  <span className="inline-flex items-center gap-1.5 flex-wrap">
                    Tap the <Share size={14} className="inline text-[#FF3B4E]" />{' '}
                    <strong className="text-neutral-900 dark:text-white">
                      Share
                    </strong>{' '}
                    button in Safari.
                  </span>
                </li>
                <li className="flex items-center gap-2.5">
                  <span className="w-6 h-6 rounded-full bg-neutral-100 dark:bg-white/8 text-neutral-900 dark:text-white text-xs font-semibold flex items-center justify-center shrink-0">
                    2
                  </span>
                  <span>
                    Select{' '}
                    <strong className="text-neutral-900 dark:text-white">
                      Add to Home Screen
                    </strong>
                    .
                  </span>
                </li>
              </ol>

              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="w-full min-h-[44px] rounded-xl bg-[#E11D38] dark:bg-[#FF3B4E] text-white text-sm font-medium hover:opacity-90 transition-opacity"
              >
                Got it
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
}
