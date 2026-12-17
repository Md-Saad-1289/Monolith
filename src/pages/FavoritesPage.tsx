import {Heart} from 'lucide-react';
import {MediaCard} from '../components/MediaCard';
import {MediaItem} from '../types/music';

interface FavoritesPageProps {
  library: MediaItem[];
  activeItemId: string | null;
  isPlaying: boolean;
  onPlay: (item: MediaItem, queue: MediaItem[]) => void;
  onToggleFavorite: (id: string) => void;
  onRemove: (id: string) => void;
}

export function FavoritesPage({
  library,
  activeItemId,
  isPlaying,
  onPlay,
  onToggleFavorite,
  onRemove,
}: FavoritesPageProps) {
  const favorites = library.filter((item) => item.isFavorite);

  if (favorites.length === 0) {
    return (
      <section className="py-16 sm:py-24 flex flex-col items-center justify-center text-center max-w-md mx-auto">
        <div className="w-12 h-12 rounded-2xl bg-neutral-200/70 dark:bg-white/6 flex items-center justify-center text-neutral-600 dark:text-neutral-300 mb-5">
          <Heart size={22} strokeWidth={1.75} />
        </div>
        <h2 className="text-xl font-semibold tracking-tight text-neutral-900 dark:text-[#F4F4F6]">
          No favorites yet
        </h2>
        <p className="text-sm text-neutral-500 dark:text-[#9A9AA6] mt-2 leading-relaxed">
          Tap the heart on any video or playlist to keep it here for quick listening.
        </p>
      </section>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold tracking-tight text-neutral-900 dark:text-[#F4F4F6]">
          Favorites
        </h2>
        <span className="text-xs text-neutral-500 dark:text-[#9A9AA6] font-mono-tabular">
          {favorites.length}
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {favorites.map((item) => (
          <MediaCard
            key={item.id}
            item={item}
            layout="grid"
            isActive={activeItemId === item.id}
            isPlaying={isPlaying}
            onPlay={(selected) => onPlay(selected, favorites)}
            onToggleFavorite={onToggleFavorite}
            onRemove={onRemove}
          />
        ))}
      </div>
    </div>
  );
}
