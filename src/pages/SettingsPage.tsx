import {Moon, Sun, Trash2} from 'lucide-react';
import {useState} from 'react';
import {ThemeMode} from '../types/music';

interface SettingsPageProps {
  theme: ThemeMode;
  libraryCount: number;
  onChangeTheme: (theme: ThemeMode) => void;
  onClearLibrary: () => void;
}

export function SettingsPage({
  theme,
  libraryCount,
  onChangeTheme,
  onClearLibrary,
}: SettingsPageProps) {
  const [confirmingClear, setConfirmingClear] = useState(false);

  const handleConfirmClear = () => {
    onClearLibrary();
    setConfirmingClear(false);
  };

  return (
    <div className="max-w-xl mx-auto space-y-6">
      <h2 className="text-lg font-semibold tracking-tight text-neutral-900 dark:text-[#F4F4F6]">
        Settings
      </h2>

      <div className="rounded-2xl bg-white dark:bg-[#141418] border border-black/8 dark:border-white/8 divide-y divide-black/8 dark:divide-white/8">
        <div className="p-4 sm:p-5 flex items-center justify-between gap-4">
          <div>
            <h3 className="text-sm font-semibold text-neutral-900 dark:text-[#F4F4F6]">
              Theme
            </h3>
            <p className="text-xs text-neutral-500 dark:text-[#9A9AA6] mt-0.5">
              Switch between dark and light appearance
            </p>
          </div>

          <div
            role="group"
            aria-label="Theme selection"
            className="inline-flex items-center gap-1 p-1 rounded-xl bg-neutral-100 dark:bg-[#0E0E12] border border-black/6 dark:border-white/8 shrink-0"
          >
            <button
              type="button"
              onClick={() => onChangeTheme('dark')}
              aria-pressed={theme === 'dark'}
              className={`min-h-[38px] px-3 py-1.5 inline-flex items-center gap-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                theme === 'dark'
                  ? 'bg-white dark:bg-[#22222A] text-neutral-900 dark:text-white shadow-xs'
                  : 'text-neutral-600 dark:text-[#9A9AA6] hover:text-neutral-900 dark:hover:text-white'
              }`}
            >
              <Moon size={14} />
              <span>Dark</span>
            </button>
            <button
              type="button"
              onClick={() => onChangeTheme('light')}
              aria-pressed={theme === 'light'}
              className={`min-h-[38px] px-3 py-1.5 inline-flex items-center gap-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                theme === 'light'
                  ? 'bg-white dark:bg-[#22222A] text-neutral-900 dark:text-white shadow-xs'
                  : 'text-neutral-600 dark:text-[#9A9AA6] hover:text-neutral-900 dark:hover:text-white'
              }`}
            >
              <Sun size={14} />
              <span>Light</span>
            </button>
          </div>
        </div>

        <div className="p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h3 className="text-sm font-semibold text-neutral-900 dark:text-[#F4F4F6]">
              Clear Library
            </h3>
            <p className="text-xs text-neutral-500 dark:text-[#9A9AA6] mt-0.5">
              Remove all saved items, favorites, and playback history ({' '}
              <span className="font-mono-tabular">{libraryCount}</span> saved)
            </p>
          </div>

          {!confirmingClear ? (
            <button
              type="button"
              disabled={libraryCount === 0}
              onClick={() => setConfirmingClear(true)}
              className="min-h-[42px] px-4 inline-flex items-center gap-2 rounded-xl border border-red-500/25 text-red-600 dark:text-red-400 text-xs font-medium hover:bg-red-500/10 disabled:opacity-40 disabled:pointer-events-none transition-colors whitespace-nowrap shrink-0"
            >
              <Trash2 size={15} />
              <span>Clear Library</span>
            </button>
          ) : (
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setConfirmingClear(false)}
                className="min-h-[42px] px-3.5 rounded-xl bg-neutral-100 dark:bg-white/8 text-xs font-medium text-neutral-700 dark:text-neutral-200 hover:bg-neutral-200 dark:hover:bg-white/12 transition-colors whitespace-nowrap"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmClear}
                className="min-h-[42px] px-3.5 rounded-xl bg-red-600 text-white text-xs font-medium hover:bg-red-700 transition-colors whitespace-nowrap"
              >
                Confirm Clear
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
