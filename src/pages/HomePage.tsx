import {Disc3, Pause, Play, Plus} from 'lucide-react';
import {MediaThumbnail} from '../components/MediaThumbnail';
import {HistoryEntry, MediaItem} from '../types/music';

interface HomePageProps {
  library: MediaItem[];
  history: HistoryEntry[];
  activeItemId: string | null;
  isPlaying: boolean;
  onPlay: (item: MediaItem, queue: MediaItem[]) => void;
  onGoToAdd: () => void;
}

export function HomePage({
  library,
  history,
  activeItemId,
  isPlaying,
  onPlay,
  onGoToAdd,
}: HomePageProps) {
  const itemMap = new Map(library.map((item) => [item.id, item]));

  const recentlyPlayed: MediaItem[] = [];
  const seenIds = new Set<string>();
  for (const entry of history) {
    if (seenIds.has(entry.itemId)) continue;
    const found = itemMap.get(entry.itemId);
    if (found) {
      seenIds.add(found.id);
      recentlyPlayed.push(found);
      if (recentlyPlayed.length >= 10) break;
    }
  }

  const recentlyAdded = [...library].sort((a, b) => b.addedAt - a.addedAt);
  const playlists = library.filter((item) => item.type === 'playlist');

  if (library.length === 0) {
    return (
      <section className="py-20 sm:py-28 flex flex-col items-center justify-center text-center max-w-sm mx-auto">
        <div className="w-14 h-14 rounded-2xl bg-neutral-200/70 dark:bg-[#141418] border border-black/8 dark:border-white/8 flex items-center justify-center text-neutral-600 dark:text-neutral-300 mb-5">
          <Disc3 size={24} strokeWidth={1.75} />
        </div>
        <h1 className="text-xl font-semibold tracking-tight text-neutral-900 dark:text-[#F4F4F6] text-balance">
          Your music starts here
        </h1>
        <button
          type="button"
          onClick={onGoToAdd}
          className="mt-6 min-h-[44px] px-5 py-2.5 inline-flex items-center gap-2 rounded-full bg-[#E11D38] dark:bg-[#FF3B4E] text-white text-sm font-medium hover:opacity-90 transition-opacity focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF3B4E]"
        >
          <Plus size={18} />
          <span>Add YouTube Link</span>
        </button>
      </section>
    );
  }

  const activeItem = activeItemId ? itemMap.get(activeItemId) : undefined;
  const featuredItem = activeItem ?? recentlyPlayed[0] ?? recentlyAdded[0];
  const isFeaturedActive = activeItemId === featuredItem.id;
  const isFeaturedPlaying = isFeaturedActive && isPlaying;

  const horizontalItems =
    recentlyPlayed.length > 0 ? recentlyPlayed : recentlyAdded.slice(0, 10);
  const horizontalTitle =
    recentlyPlayed.length > 0 ? 'Recently Played' : 'Recently Added';

  const featuredSubtitle = [
    featuredItem.type === 'playlist' ? 'Playlist' : 'Video',
    featuredItem.author,
  ]
    .filter(Boolean)
    .join(' · ');

  return (
    <div className="space-y-8 sm:space-y-10">
      {/* Featured Music Card */}
      <section aria-label="Featured track">
        <button
          type="button"
          onClick={() => onPlay(featuredItem, library)}
          className="group relative w-full h-56 sm:h-72 lg:h-80 rounded-3xl overflow-hidden bg-[#141418] border border-black/8 dark:border-white/8 text-left block focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF3B4E]"
        >
          <MediaThumbnail
            src={featuredItem.thumbnailUrl}
            alt={featuredItem.title}
            type={featuredItem.type}
            className="w-full h-full transition-transform duration-300 ease-out group-hover:scale-[1.02]"
            iconSize={40}
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/40 to-black/10" />

          <div className="absolute inset-x-0 bottom-0 p-5 sm:p-7 flex items-end justify-between gap-4">
            <div className="min-w-0 flex-1">
              <p className="text-xs font-medium text-white/75 truncate">
                {featuredSubtitle}
              </p>
              <h1 className="mt-1 text-xl sm:text-3xl font-bold tracking-tight text-white line-clamp-2 text-balance">
                {featuredItem.title}
              </h1>
            </div>

            <span
              aria-hidden="true"
              className="w-12 h-12 sm:w-14 sm:h-14 rounded-full bg-[#FF3B4E] text-white shadow-xl flex items-center justify-center shrink-0 transition-transform duration-150 group-hover:scale-105"
            >
              {isFeaturedPlaying ? (
                <Pause size={22} fill="currentColor" />
              ) : (
                <Play size={22} fill="currentColor" className="ml-0.5" />
              )}
            </span>
          </div>
        </button>
      </section>

      {/* Recently Played — Horizontal Scrolling Music Cards */}
      <section aria-labelledby="recently-played-heading">
        <h2
          id="recently-played-heading"
          className="text-base sm:text-lg font-semibold tracking-tight text-neutral-900 dark:text-[#F4F4F6] mb-3.5"
        >
          {horizontalTitle}
        </h2>

        <div className="flex gap-3.5 sm:gap-4 overflow-x-auto no-scrollbar snap-x snap-mandatory -mx-4 px-4 sm:mx-0 sm:px-0">
          {horizontalItems.map((item) => {
            const isActive = activeItemId === item.id;
            const showPause = isActive && isPlaying;
            return (
              <button
                key={`recent-${item.id}`}
                type="button"
                onClick={() => onPlay(item, horizontalItems)}
                className="group w-[144px] sm:w-[172px] shrink-0 snap-start text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF3B4E] rounded-2xl"
              >
                <div className="relative aspect-square w-full rounded-2xl overflow-hidden bg-neutral-200 dark:bg-[#141418] border border-black/6 dark:border-white/8">
                  <MediaThumbnail
                    src={item.thumbnailUrl}
                    alt={item.title}
                    type={item.type}
                    className="w-full h-full transition-transform duration-200 ease-out group-hover:scale-[1.03]"
                    iconSize={26}
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-150" />
                  <span
                    aria-hidden="true"
                    className={`absolute bottom-2.5 right-2.5 w-10 h-10 rounded-full bg-[#FF3B4E] text-white shadow-lg flex items-center justify-center transition-all duration-150 ${
                      isActive
                        ? 'opacity-100 translate-y-0'
                        : 'opacity-0 translate-y-1 group-hover:opacity-100 group-hover:translate-y-0'
                    }`}
                  >
                    {showPause ? (
                      <Pause size={16} fill="currentColor" />
                    ) : (
                      <Play size={16} fill="currentColor" className="ml-0.5" />
                    )}
                  </span>
                </div>

                <p
                  className={`mt-2.5 text-sm font-medium truncate ${
                    isActive
                      ? 'text-[#E11D38] dark:text-[#FF3B4E]'
                      : 'text-neutral-900 dark:text-[#F4F4F6]'
                  }`}
                >
                  {item.title}
                </p>
                <p className="text-xs text-neutral-500 dark:text-[#9A9AA6] truncate mt-0.5">
                  {item.author || (item.type === 'playlist' ? 'Playlist' : 'Video')}
                </p>
              </button>
            );
          })}
        </div>
      </section>

      {/* Your Playlists — Clean 2-Column Grid */}
      <section aria-labelledby="your-playlists-heading">
        <h2
          id="your-playlists-heading"
          className="text-base sm:text-lg font-semibold tracking-tight text-neutral-900 dark:text-[#F4F4F6] mb-3.5"
        >
          Your Playlists
        </h2>

        {playlists.length === 0 ? (
          <button
            type="button"
            onClick={onGoToAdd}
            className="w-full sm:w-auto min-h-[56px] px-4 py-3 inline-flex items-center gap-3 rounded-2xl bg-white dark:bg-[#141418] border border-black/8 dark:border-white/8 hover:bg-neutral-100 dark:hover:bg-[#1B1B22] transition-colors text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF3B4E]"
          >
            <span className="w-10 h-10 rounded-xl bg-neutral-100 dark:bg-white/6 flex items-center justify-center text-neutral-600 dark:text-neutral-300 shrink-0">
              <Plus size={18} />
            </span>
            <span className="text-sm font-medium text-neutral-800 dark:text-[#F4F4F6]">
              Add a YouTube playlist
            </span>
          </button>
        ) : (
          <div className="grid grid-cols-2 gap-3 sm:gap-4">
            {playlists.map((playlist) => {
              const isActive = activeItemId === playlist.id;
              const showPause = isActive && isPlaying;
              return (
                <button
                  key={`playlist-${playlist.id}`}
                  type="button"
                  onClick={() => onPlay(playlist, playlists)}
                  className={`group flex items-center gap-3 sm:gap-4 p-2 sm:p-2.5 rounded-2xl border transition-colors duration-150 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF3B4E] ${
                    isActive
                      ? 'bg-neutral-100 dark:bg-[#1C1C24] border-[#E11D38]/40 dark:border-[#FF3B4E]/40'
                      : 'bg-white dark:bg-[#141418] border-black/6 dark:border-white/8 hover:bg-neutral-100 dark:hover:bg-[#1A1A21]'
                  }`}
                >
                  <div className="relative w-14 h-14 sm:w-20 sm:h-20 rounded-xl overflow-hidden shrink-0">
                    <MediaThumbnail
                      src={playlist.thumbnailUrl}
                      alt={playlist.title}
                      type="playlist"
                      className="w-full h-full transition-transform duration-200 group-hover:scale-[1.04]"
                      iconSize={20}
                    />
                    <span
                      aria-hidden="true"
                      className={`absolute inset-0 bg-black/45 flex items-center justify-center text-white transition-opacity duration-150 ${
                        isActive
                          ? 'opacity-100'
                          : 'opacity-0 group-hover:opacity-100'
                      }`}
                    >
                      {showPause ? (
                        <Pause size={18} fill="currentColor" />
                      ) : (
                        <Play size={18} fill="currentColor" className="ml-0.5" />
                      )}
                    </span>
                  </div>

                  <div className="min-w-0 flex-1 pr-1">
                    <p
                      className={`text-sm font-semibold line-clamp-2 leading-snug ${
                        isActive
                          ? 'text-[#E11D38] dark:text-[#FF3B4E]'
                          : 'text-neutral-900 dark:text-[#F4F4F6]'
                      }`}
                    >
                      {playlist.title}
                    </p>
                    {playlist.author && (
                      <p className="text-xs text-neutral-500 dark:text-[#9A9AA6] truncate mt-0.5">
                        {playlist.author}
                      </p>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
