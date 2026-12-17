import {Library, MoreVertical, Pause, Play, Plus, Trash2} from 'lucide-react';
import {useEffect, useRef, useState} from 'react';
import {MediaThumbnail} from '../components/MediaThumbnail';
import {MediaItem} from '../types/music';

interface LibraryPageProps {
  library: MediaItem[];
  activeItemId: string | null;
  isPlaying: boolean;
  onPlay: (item: MediaItem, queue: MediaItem[]) => void;
  onToggleFavorite: (id: string) => void;
  onRemove: (id: string) => void;
  onGoToAdd: () => void;
}

export function LibraryPage({
  library,
  activeItemId,
  isPlaying,
  onPlay,
  onRemove,
  onGoToAdd,
}: LibraryPageProps) {
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);
  const menuContainerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!openMenuId) return;

    const handlePointerDown = (event: MouseEvent) => {
      if (
        menuContainerRef.current &&
        !menuContainerRef.current.contains(event.target as Node)
      ) {
        setOpenMenuId(null);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpenMenuId(null);
      }
    };

    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [openMenuId]);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-neutral-900 dark:text-[#F4F4F6]">
          Your Library
        </h1>
        <button
          type="button"
          onClick={onGoToAdd}
          aria-label="Add YouTube video or playlist"
          className="min-h-[44px] min-w-[44px] -mr-2 flex items-center justify-center rounded-full text-neutral-700 dark:text-neutral-200 hover:bg-neutral-200/70 dark:hover:bg-white/10 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF3B4E]"
        >
          <Plus size={22} strokeWidth={2} />
        </button>
      </div>

      {library.length === 0 ? (
        <section className="py-20 sm:py-24 flex flex-col items-center justify-center text-center max-w-sm mx-auto">
          <div className="w-14 h-14 rounded-2xl bg-neutral-200/70 dark:bg-[#141418] border border-black/8 dark:border-white/8 flex items-center justify-center text-neutral-600 dark:text-neutral-300 mb-5">
            <Library size={24} strokeWidth={1.75} />
          </div>
          <h2 className="text-lg font-semibold tracking-tight text-neutral-900 dark:text-[#F4F4F6]">
            Your library is empty
          </h2>
          <button
            type="button"
            onClick={onGoToAdd}
            className="mt-5 min-h-[44px] px-5 py-2.5 inline-flex items-center gap-2 rounded-full bg-[#E11D38] dark:bg-[#FF3B4E] text-white text-sm font-medium hover:opacity-90 transition-opacity focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF3B4E]"
          >
            <Plus size={18} />
            <span>Add Music</span>
          </button>
        </section>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3.5 sm:gap-5">
          {library.map((item) => {
            const isActive = activeItemId === item.id;
            const showPause = isActive && isPlaying;
            const isMenuOpen = openMenuId === item.id;

            return (
              <div key={item.id} className="group relative">
                <button
                  type="button"
                  onClick={() => onPlay(item, library)}
                  aria-label={showPause ? `Pause ${item.title}` : `Play ${item.title}`}
                  className="relative block w-full aspect-square rounded-2xl overflow-hidden bg-neutral-200 dark:bg-[#141418] border border-black/6 dark:border-white/8 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF3B4E]"
                >
                  <MediaThumbnail
                    src={item.thumbnailUrl}
                    alt={item.title}
                    type={item.type}
                    className="w-full h-full transition-transform duration-200 ease-out group-hover:scale-[1.03]"
                    iconSize={28}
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
                </button>

                <div className="mt-2.5 flex items-start justify-between gap-1">
                  <button
                    type="button"
                    onClick={() => onPlay(item, library)}
                    className="min-w-0 flex-1 text-left focus-visible:outline-none"
                  >
                    <h2
                      className={`text-sm font-semibold truncate ${
                        isActive
                          ? 'text-[#E11D38] dark:text-[#FF3B4E]'
                          : 'text-neutral-900 dark:text-[#F4F4F6]'
                      }`}
                    >
                      {item.title}
                    </h2>
                    <p className="text-xs text-neutral-500 dark:text-[#9A9AA6] mt-0.5">
                      {item.type === 'playlist' ? 'Playlist' : 'Video'}
                    </p>
                  </button>

                  <div
                    ref={isMenuOpen ? menuContainerRef : null}
                    className="relative shrink-0"
                  >
                    <button
                      type="button"
                      onClick={() =>
                        setOpenMenuId((prev) => (prev === item.id ? null : item.id))
                      }
                      aria-label={`More options for ${item.title}`}
                      aria-expanded={isMenuOpen}
                      aria-haspopup="menu"
                      className="min-h-[44px] min-w-[44px] -mr-2.5 -mt-1.5 flex items-center justify-center rounded-full text-neutral-400 dark:text-neutral-500 hover:text-neutral-900 dark:hover:text-white transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF3B4E]"
                    >
                      <MoreVertical size={17} />
                    </button>

                    {isMenuOpen && (
                      <div
                        role="menu"
                        className="absolute right-0 bottom-full mb-1 z-20 min-w-[144px] rounded-xl bg-white dark:bg-[#1C1C24] border border-black/10 dark:border-white/12 shadow-xl p-1"
                      >
                        <button
                          type="button"
                          role="menuitem"
                          onClick={() => {
                            setOpenMenuId(null);
                            onRemove(item.id);
                          }}
                          className="w-full min-h-[40px] px-3 py-2 flex items-center gap-2 rounded-lg text-xs font-medium text-red-600 dark:text-red-400 hover:bg-red-500/10 transition-colors"
                        >
                          <Trash2 size={14} />
                          <span>Remove</span>
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
