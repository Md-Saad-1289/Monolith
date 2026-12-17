import {ChevronUp, Pause, Play, SkipBack, SkipForward} from 'lucide-react';
import {LiveTrackInfo} from '../hooks/useYouTubePlayer';
import {MediaItem} from '../types/music';
import {getVideoThumbnailUrl} from '../utils/youtube';
import {MediaThumbnail} from './MediaThumbnail';

interface MiniPlayerProps {
  item: MediaItem;
  liveTrack: LiveTrackInfo;
  isPlaying: boolean;
  isBuffering: boolean;
  autoplayBlocked: boolean;
  onTogglePlayPause: () => void;
  onNext: () => void;
  onPrevious: () => void;
  onExpand: () => void;
}

export function MiniPlayer({
  item,
  liveTrack,
  isPlaying,
  isBuffering,
  autoplayBlocked,
  onTogglePlayPause,
  onNext,
  onPrevious,
  onExpand,
}: MiniPlayerProps) {
  const displayTitle = liveTrack.title || item.title;
  const displayThumbnail = liveTrack.videoId
    ? getVideoThumbnailUrl(liveTrack.videoId)
    : item.thumbnailUrl;

  const statusText = autoplayBlocked
    ? 'Tap Play or open player to start'
    : isBuffering
      ? 'Loading player...'
      : item.type === 'playlist'
        ? item.title
        : liveTrack.author || item.author || 'YouTube';

  return (
    <div
      role="region"
      aria-label="Mini player"
      className="fixed bottom-[52px] left-0 right-0 z-30 h-[54px] bg-white/95 dark:bg-[#141418]/95 backdrop-blur-md border-t border-black/8 dark:border-white/8"
    >
      <div className="max-w-5xl mx-auto h-full px-3 sm:px-6 flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={onExpand}
          aria-label="Open player view"
          className="flex items-center gap-3 min-w-0 flex-1 text-left py-1 rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF3B4E]"
        >
          <MediaThumbnail
            src={displayThumbnail}
            alt={displayTitle}
            type={item.type}
            className="w-11 h-9 rounded-lg shrink-0"
            iconSize={16}
          />
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold text-neutral-900 dark:text-[#F4F4F6] truncate">
              {displayTitle}
            </p>
            <p
              className={`text-xs truncate ${
                autoplayBlocked
                  ? 'text-[#E11D38] dark:text-[#FF3B4E]'
                  : 'text-neutral-500 dark:text-[#9A9AA6]'
              }`}
            >
              {statusText}
            </p>
          </div>
        </button>

        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={onPrevious}
            aria-label="Previous track"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-neutral-700 dark:text-neutral-200 hover:bg-black/5 dark:hover:bg-white/8 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF3B4E]"
          >
            <SkipBack size={18} fill="currentColor" />
          </button>

          <button
            type="button"
            onClick={onTogglePlayPause}
            aria-label={isPlaying ? 'Pause' : 'Play'}
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-neutral-900 dark:text-white hover:bg-black/5 dark:hover:bg-white/8 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF3B4E]"
          >
            {isPlaying ? (
              <Pause size={20} fill="currentColor" />
            ) : (
              <Play size={20} fill="currentColor" className="ml-0.5" />
            )}
          </button>

          <button
            type="button"
            onClick={onNext}
            aria-label="Next track"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-neutral-700 dark:text-neutral-200 hover:bg-black/5 dark:hover:bg-white/8 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF3B4E]"
          >
            <SkipForward size={18} fill="currentColor" />
          </button>

          <button
            type="button"
            onClick={onExpand}
            aria-label="Expand official YouTube player"
            className="hidden sm:flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-neutral-500 dark:text-[#9A9AA6] hover:text-neutral-900 dark:hover:text-white transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF3B4E]"
          >
            <ChevronUp size={18} />
          </button>
        </div>
      </div>
    </div>
  );
}
