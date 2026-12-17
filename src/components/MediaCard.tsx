import {Heart, Pause, Play, Trash2} from 'lucide-react';
import {MediaItem} from '../types/music';
import {MediaThumbnail} from './MediaThumbnail';

interface MediaCardProps {
  item: MediaItem;
  isActive: boolean;
  isPlaying: boolean;
  onPlay: (item: MediaItem) => void;
  onToggleFavorite: (id: string) => void;
  onRemove: (id: string) => void;
  layout?: 'row' | 'grid';
}

export function MediaCard({
  item,
  isActive,
  isPlaying,
  onPlay,
  onToggleFavorite,
  onRemove,
  layout = 'row',
}: MediaCardProps) {
  const showPauseIcon = isActive && isPlaying;
  const typeLabel = item.type === 'playlist' ? 'Playlist' : 'Video';
  const subtitle = item.author ? `${typeLabel} · ${item.author}` : typeLabel;

  if (layout === 'grid') {
    return (
      <div
        className={`group rounded-2xl border transition-colors duration-150 overflow-hidden ${
          isActive
            ? 'bg-neutral-100 dark:bg-[#1A1A21] border-[#E11D38]/40 dark:border-[#FF3B4E]/40'
            : 'bg-white dark:bg-[#141418] border-black/8 dark:border-white/8 hover:border-black/15 dark:hover:border-white/15'
        }`}
      >
        <button
          type="button"
          onClick={() => onPlay(item)}
          className="relative block w-full aspect-video overflow-hidden focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF3B4E]"
          aria-label={showPauseIcon ? `Pause ${item.title}` : `Play ${item.title}`}
        >
          <MediaThumbnail
            src={item.thumbnailUrl}
            alt={item.title}
            type={item.type}
            className="w-full h-full transition-transform duration-200 group-hover:scale-[1.02]"
            iconSize={28}
          />
          <div
            className={`absolute inset-0 bg-gradient-to-t from-black/70 via-black/15 to-transparent flex items-end justify-end p-3 transition-opacity duration-150 ${
              isActive ? 'opacity-100' : 'opacity-0 group-hover:opacity-100 focus-within:opacity-100'
            }`}
          >
            <span className="inline-flex items-center justify-center w-11 h-11 rounded-full bg-[#FF3B4E] text-white shadow-md">
              {showPauseIcon ? (
                <Pause size={18} fill="currentColor" />
              ) : (
                <Play size={18} fill="currentColor" className="ml-0.5" />
              )}
            </span>
          </div>
        </button>

        <div className="p-3.5 flex items-start justify-between gap-2">
          <button
            type="button"
            onClick={() => onPlay(item)}
            className="min-w-0 flex-1 text-left focus-visible:outline-none"
          >
            <h3
              className={`text-sm font-semibold truncate ${
                isActive
                  ? 'text-[#E11D38] dark:text-[#FF3B4E]'
                  : 'text-neutral-900 dark:text-[#F4F4F6]'
              }`}
            >
              {item.title}
            </h3>
            <p className="text-xs text-neutral-500 dark:text-[#9A9AA6] truncate mt-0.5">
              {subtitle}
            </p>
          </button>

          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={() => onToggleFavorite(item.id)}
              aria-label={item.isFavorite ? `Remove ${item.title} from favorites` : `Add ${item.title} to favorites`}
              className={`min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF3B4E] ${
                item.isFavorite
                  ? 'text-[#E11D38] dark:text-[#FF3B4E]'
                  : 'text-neutral-400 dark:text-neutral-500 hover:text-neutral-700 dark:hover:text-neutral-200'
              }`}
            >
              <Heart size={18} fill={item.isFavorite ? 'currentColor' : 'none'} />
            </button>
            <button
              type="button"
              onClick={() => onRemove(item.id)}
              aria-label={`Remove ${item.title} from library`}
              className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-neutral-400 dark:text-neutral-500 hover:text-red-600 dark:hover:text-red-400 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF3B4E]"
            >
              <Trash2 size={17} />
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      className={`group flex items-center gap-3 p-2.5 rounded-2xl border transition-colors duration-150 ${
        isActive
          ? 'bg-neutral-100 dark:bg-[#1A1A21] border-[#E11D38]/40 dark:border-[#FF3B4E]/40'
          : 'bg-white dark:bg-[#141418] border-black/8 dark:border-white/8 hover:border-black/15 dark:hover:border-white/15'
      }`}
    >
      <button
        type="button"
        onClick={() => onPlay(item)}
        aria-label={showPauseIcon ? `Pause ${item.title}` : `Play ${item.title}`}
        className="relative w-16 h-12 rounded-xl overflow-hidden shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF3B4E]"
      >
        <MediaThumbnail
          src={item.thumbnailUrl}
          alt={item.title}
          type={item.type}
          className="w-full h-full"
          iconSize={18}
        />
        <span
          className={`absolute inset-0 bg-black/45 flex items-center justify-center text-white transition-opacity duration-150 ${
            isActive ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'
          }`}
        >
          {showPauseIcon ? (
            <Pause size={16} fill="currentColor" />
          ) : (
            <Play size={16} fill="currentColor" className="ml-0.5" />
          )}
        </span>
      </button>

      <button
        type="button"
        onClick={() => onPlay(item)}
        className="min-w-0 flex-1 text-left py-1 focus-visible:outline-none"
      >
        <h3
          className={`text-sm font-semibold truncate ${
            isActive
              ? 'text-[#E11D38] dark:text-[#FF3B4E]'
              : 'text-neutral-900 dark:text-[#F4F4F6]'
          }`}
        >
          {item.title}
        </h3>
        <p className="text-xs text-neutral-500 dark:text-[#9A9AA6] truncate mt-0.5">
          {subtitle}
        </p>
      </button>

      <div className="flex items-center shrink-0">
        <button
          type="button"
          onClick={() => onToggleFavorite(item.id)}
          aria-label={item.isFavorite ? `Remove ${item.title} from favorites` : `Add ${item.title} to favorites`}
          className={`min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF3B4E] ${
            item.isFavorite
              ? 'text-[#E11D38] dark:text-[#FF3B4E]'
              : 'text-neutral-400 dark:text-neutral-500 hover:text-neutral-700 dark:hover:text-neutral-200'
          }`}
        >
          <Heart size={18} fill={item.isFavorite ? 'currentColor' : 'none'} />
        </button>
        <button
          type="button"
          onClick={() => onRemove(item.id)}
          aria-label={`Remove ${item.title} from library`}
          className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-neutral-400 dark:text-neutral-500 hover:text-red-600 dark:hover:text-red-400 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF3B4E]"
        >
          <Trash2 size={17} />
        </button>
      </div>
    </div>
  );
}
