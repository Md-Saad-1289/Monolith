import {
  AlertCircle,
  ChevronDown,
  Heart,
  Pause,
  Play,
  SkipBack,
  SkipForward,
  X,
} from 'lucide-react';
import {RefObject} from 'react';
import {LiveTrackInfo} from '../hooks/useYouTubePlayer';
import {MediaItem} from '../types/music';

interface PlayerStageProps {
  containerRef: RefObject<HTMLDivElement | null>;
  activeItem: MediaItem | null;
  liveTrack: LiveTrackInfo;
  isPlaying: boolean;
  autoplayBlocked: boolean;
  isExpanded: boolean;
  playerError: string | null;
  onCollapse: () => void;
  onClosePlayer: () => void;
  onTogglePlayPause: () => void;
  onNext: () => void;
  onPrevious: () => void;
  onToggleFavorite: (id: string) => void;
}

export function PlayerStage({
  containerRef,
  activeItem,
  liveTrack,
  isPlaying,
  autoplayBlocked,
  isExpanded,
  playerError,
  onCollapse,
  onClosePlayer,
  onTogglePlayPause,
  onNext,
  onPrevious,
  onToggleFavorite,
}: PlayerStageProps) {
  const displayTitle = liveTrack.title || activeItem?.title || 'Now Playing';
  const displayAuthor =
    liveTrack.author ||
    activeItem?.author ||
    (activeItem?.type === 'playlist' ? 'YouTube Playlist' : 'YouTube');

  return (
    <div
      className={
        isExpanded && activeItem
          ? 'fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-black/75 backdrop-blur-md'
          : 'fixed bottom-0 right-0 z-0 w-[240px] h-[200px] pointer-events-none overflow-hidden'
      }
      aria-hidden={!isExpanded}
    >
      <div
        className={
          isExpanded && activeItem
            ? 'w-full max-w-3xl rounded-3xl bg-white dark:bg-[#141418] border border-black/10 dark:border-white/10 shadow-2xl overflow-hidden'
            : 'w-full h-full'
        }
      >
        {isExpanded && activeItem && (
          <div className="flex items-center justify-between px-4 sm:px-6 pt-4 pb-3 border-b border-black/8 dark:border-white/8">
            <button
              type="button"
              onClick={onCollapse}
              aria-label="Minimize player"
              className="min-h-[44px] px-2 -ml-2 inline-flex items-center gap-1.5 text-sm font-medium text-neutral-600 dark:text-[#9A9AA6] hover:text-neutral-900 dark:hover:text-white rounded-xl transition-colors"
            >
              <ChevronDown size={18} />
              <span>Minimize</span>
            </button>

            <span className="text-xs font-medium text-neutral-500 dark:text-[#9A9AA6]">
              {activeItem.type === 'playlist' ? 'Playlist' : 'Video'}
            </span>

            <button
              type="button"
              onClick={onClosePlayer}
              aria-label="Stop and close player"
              className="min-h-[44px] min-w-[44px] -mr-2 flex items-center justify-center text-neutral-500 dark:text-[#9A9AA6] hover:text-neutral-900 dark:hover:text-white rounded-xl transition-colors"
            >
              <X size={18} />
            </button>
          </div>
        )}

        <div
          className={
            isExpanded && activeItem
              ? 'p-4 sm:p-6 space-y-5'
              : 'w-full h-full'
          }
        >
          <div
            className={
              isExpanded && activeItem
                ? 'relative w-full aspect-video rounded-2xl overflow-hidden bg-black'
                : 'w-full h-full'
            }
          >
            <div ref={containerRef} className="w-full h-full" />
          </div>

          {isExpanded && activeItem && (
            <>
              {playerError && (
                <div
                  role="alert"
                  className="flex items-center gap-2.5 p-3 rounded-xl bg-red-500/10 border border-red-500/20 text-sm text-red-600 dark:text-red-400"
                >
                  <AlertCircle size={18} className="shrink-0" />
                  <span>{playerError}</span>
                </div>
              )}

              {autoplayBlocked && !playerError && (
                <div
                  role="status"
                  className="flex items-center justify-between gap-3 p-3 rounded-xl bg-amber-500/10 border border-amber-500/20 text-sm text-amber-700 dark:text-amber-300"
                >
                  <span>
                    Browser paused autoplay. Tap Play above or below to start playback.
                  </span>
                </div>
              )}

              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0 flex-1">
                  <h2 className="text-lg font-semibold text-neutral-900 dark:text-[#F4F4F6] truncate">
                    {displayTitle}
                  </h2>
                  <p className="text-sm text-neutral-500 dark:text-[#9A9AA6] truncate mt-0.5">
                    {displayAuthor}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => onToggleFavorite(activeItem.id)}
                  aria-label={
                    activeItem.isFavorite
                      ? 'Remove from favorites'
                      : 'Add to favorites'
                  }
                  className={`min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl transition-colors ${
                    activeItem.isFavorite
                      ? 'text-[#E11D38] dark:text-[#FF3B4E]'
                      : 'text-neutral-400 hover:text-neutral-900 dark:hover:text-white'
                  }`}
                >
                  <Heart
                    size={22}
                    fill={activeItem.isFavorite ? 'currentColor' : 'none'}
                  />
                </button>
              </div>

              <div className="flex items-center justify-center gap-4 pt-1">
                <button
                  type="button"
                  onClick={onPrevious}
                  aria-label="Previous track"
                  className="min-h-[48px] min-w-[48px] flex items-center justify-center rounded-full bg-neutral-100 dark:bg-white/6 text-neutral-800 dark:text-white hover:bg-neutral-200 dark:hover:bg-white/12 transition-colors"
                >
                  <SkipBack size={20} fill="currentColor" />
                </button>

                <button
                  type="button"
                  onClick={onTogglePlayPause}
                  aria-label={isPlaying ? 'Pause' : 'Play'}
                  className="min-h-[56px] min-w-[56px] flex items-center justify-center rounded-full bg-[#E11D38] dark:bg-[#FF3B4E] text-white hover:opacity-90 transition-opacity shadow-lg"
                >
                  {isPlaying ? (
                    <Pause size={24} fill="currentColor" />
                  ) : (
                    <Play size={24} fill="currentColor" className="ml-0.5" />
                  )}
                </button>

                <button
                  type="button"
                  onClick={onNext}
                  aria-label="Next track"
                  className="min-h-[48px] min-w-[48px] flex items-center justify-center rounded-full bg-neutral-100 dark:bg-white/6 text-neutral-800 dark:text-white hover:bg-neutral-200 dark:hover:bg-white/12 transition-colors"
                >
                  <SkipForward size={20} fill="currentColor" />
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
