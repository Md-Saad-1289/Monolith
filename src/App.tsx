import {AlertCircle, User} from 'lucide-react';
import {useCallback, useEffect, useRef, useState} from 'react';
import {BottomNav} from './components/BottomNav';
import {MiniPlayer} from './components/MiniPlayer';
import {OfflineBanner} from './components/OfflineBanner';
import {PlayerStage} from './components/PlayerStage';
import {PWAInstallButton} from './components/PWAInstallButton';
import {useMediaSession} from './hooks/useMediaSession';
import {LiveTrackInfo, useYouTubePlayer} from './hooks/useYouTubePlayer';
import {AddPage} from './pages/AddPage';
import {FavoritesPage} from './pages/FavoritesPage';
import {HomePage} from './pages/HomePage';
import {LibraryPage} from './pages/LibraryPage';
import {SettingsPage} from './pages/SettingsPage';
import {HistoryEntry, MediaItem, TabId, ThemeMode} from './types/music';
import {
  clearLibraryDatabase,
  createLibraryItem,
  deleteLibraryItem,
  fetchDatabase,
  persistTheme,
  recordHistoryEntry,
  updateLibraryItem,
} from './utils/storage';
import {getVideoThumbnailUrl} from './utils/youtube';

export default function App() {
  const [activeTab, setActiveTab] = useState<TabId>('home');
  const [theme, setTheme] = useState<ThemeMode>('dark');
  const [library, setLibrary] = useState<MediaItem[]>([]);
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [isLoadingDb, setIsLoadingDb] = useState(true);
  const [dbError, setDbError] = useState<string | null>(null);

  const [activeItemId, setActiveItemId] = useState<string | null>(null);
  const [queueIds, setQueueIds] = useState<string[]>([]);
  const [isPlayerExpanded, setIsPlayerExpanded] = useState(false);

  // Load initial state from JSON database
  useEffect(() => {
    let mounted = true;
    void fetchDatabase()
      .then((data) => {
        if (!mounted) return;
        setLibrary(data.library);
        setHistory(data.history);
        setTheme(data.theme);
        setDbError(null);
      })
      .catch((err: unknown) => {
        if (!mounted) return;
        setDbError(
          err instanceof Error ? err.message : 'Unable to connect to database.',
        );
      })
      .finally(() => {
        if (mounted) setIsLoadingDb(false);
      });

    return () => {
      mounted = false;
    };
  }, []);

  // Sync dark class on <html> and PWA theme-color meta tag
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute('content', theme === 'dark' ? '#0A0A0C' : '#F7F7F9');
    }
  }, [theme]);

  const activeItem = library.find((item) => item.id === activeItemId) ?? null;

  const handleTrackMetadata = useCallback((itemId: string, info: LiveTrackInfo) => {
    if (!info.title && !info.videoId && !info.author) return;

    let patchPayload: Partial<MediaItem> | null = null;

    setLibrary((prev) => {
      let changed = false;
      const next = prev.map((item) => {
        if (item.id !== itemId) return item;

        const updates: Partial<MediaItem> = {};

        if (
          item.type === 'video' &&
          !item.isCustomTitle &&
          info.title &&
          item.title === 'YouTube Video'
        ) {
          updates.title = info.title;
        }

        if (item.type === 'video' && !item.author && info.author) {
          updates.author = info.author;
        }

        if (!item.thumbnailUrl && info.videoId) {
          updates.thumbnailUrl = getVideoThumbnailUrl(info.videoId);
        }

        if (Object.keys(updates).length === 0) return item;
        changed = true;
        patchPayload = updates;
        return {...item, ...updates};
      });

      return changed ? next : prev;
    });

    if (patchPayload) {
      void updateLibraryItem(itemId, patchPayload).catch(() => {
        // Non-critical metadata enrichment
      });
    }
  }, []);

  const recordHistory = useCallback((itemId: string) => {
    setHistory((prev) => {
      const filtered = prev.filter((entry) => entry.itemId !== itemId);
      return [{itemId, playedAt: Date.now()}, ...filtered].slice(0, 30);
    });
    void recordHistoryEntry(itemId)
      .then((res) => {
        setHistory(res.history);
      })
      .catch(() => {
        // Keep optimistic history entry
      });
  }, []);

  const getResolvedQueue = useCallback((): MediaItem[] => {
    if (queueIds.length > 0) {
      const byId = new Map(library.map((item) => [item.id, item]));
      const resolved = queueIds
        .map((id) => byId.get(id))
        .filter((item): item is MediaItem => Boolean(item));
      if (resolved.length > 0) return resolved;
    }
    return library;
  }, [queueIds, library]);

  const playMediaItemRef = useRef<(item: MediaItem, queue?: MediaItem[]) => void>(
    () => {},
  );

  const handleVideoEnded = useCallback(() => {
    const currentQueue = getResolvedQueue();
    if (!activeItemId || currentQueue.length <= 1) return;
    const index = currentQueue.findIndex((item) => item.id === activeItemId);
    if (index === -1) return;
    const nextItem = currentQueue[(index + 1) % currentQueue.length];
    if (nextItem && nextItem.id !== activeItemId) {
      playMediaItemRef.current(nextItem, currentQueue);
    }
  }, [activeItemId, getResolvedQueue]);

  const {
    containerRef,
    isPlaying,
    isBuffering,
    autoplayBlocked,
    liveTrack,
    playerError,
    playItem,
    play,
    pause,
    togglePlayPause,
    seekTo,
    getPlaybackPosition,
    stop,
    tryPlaylistNext,
    tryPlaylistPrevious,
  } = useYouTubePlayer({
    onVideoEnded: handleVideoEnded,
    onTrackMetadata: handleTrackMetadata,
  });

  const handlePlay = useCallback(
    (item: MediaItem, queue?: MediaItem[]) => {
      if (queue && queue.length > 0) {
        setQueueIds(queue.map((q) => q.id));
      } else if (queueIds.length === 0) {
        setQueueIds(library.map((q) => q.id));
      }

      if (activeItemId === item.id) {
        togglePlayPause();
        return;
      }

      setActiveItemId(item.id);
      recordHistory(item.id);
      playItem(item);
    },
    [activeItemId, library, playItem, queueIds.length, recordHistory, togglePlayPause],
  );

  playMediaItemRef.current = handlePlay;

  const handleNext = useCallback(() => {
    if (!activeItem) return;
    if (activeItem.type === 'playlist' && tryPlaylistNext()) {
      return;
    }
    const queue = getResolvedQueue();
    if (queue.length === 0) return;
    const idx = queue.findIndex((item) => item.id === activeItem.id);
    const nextIdx = idx === -1 ? 0 : (idx + 1) % queue.length;
    const nextItem = queue[nextIdx];
    if (nextItem) {
      setActiveItemId(nextItem.id);
      recordHistory(nextItem.id);
      playItem(nextItem);
    }
  }, [activeItem, getResolvedQueue, playItem, recordHistory, tryPlaylistNext]);

  const handlePrevious = useCallback(() => {
    if (!activeItem) return;
    if (activeItem.type === 'playlist' && tryPlaylistPrevious()) {
      return;
    }
    const queue = getResolvedQueue();
    if (queue.length === 0) return;
    const idx = queue.findIndex((item) => item.id === activeItem.id);
    const prevIdx =
      idx === -1 ? 0 : (idx - 1 + queue.length) % queue.length;
    const prevItem = queue[prevIdx];
    if (prevItem) {
      setActiveItemId(prevItem.id);
      recordHistory(prevItem.id);
      playItem(prevItem);
    }
  }, [activeItem, getResolvedQueue, playItem, recordHistory, tryPlaylistPrevious]);

  const handleAddItem = useCallback((newItem: MediaItem) => {
    setDbError(null);
    setLibrary((prev) => [newItem, ...prev]);
    void createLibraryItem(newItem)
      .then((res) => {
        if (res.duplicate) {
          setLibrary((prev) => prev.filter((item) => item.id !== newItem.id));
        } else {
          setLibrary((prev) =>
            prev.map((item) => (item.id === newItem.id ? res.item : item)),
          );
        }
      })
      .catch((err: unknown) => {
        setLibrary((prev) => prev.filter((item) => item.id !== newItem.id));
        setDbError(
          err instanceof Error ? err.message : 'Failed to save item to database.',
        );
      });
  }, []);

  const handleToggleFavorite = useCallback(
    (id: string) => {
      const target = library.find((item) => item.id === id);
      if (!target) return;
      const nextValue = !target.isFavorite;

      setLibrary((prev) =>
        prev.map((item) =>
          item.id === id ? {...item, isFavorite: nextValue} : item,
        ),
      );

      void updateLibraryItem(id, {isFavorite: nextValue}).catch((err: unknown) => {
        setLibrary((prev) =>
          prev.map((item) =>
            item.id === id ? {...item, isFavorite: !nextValue} : item,
          ),
        );
        setDbError(
          err instanceof Error ? err.message : 'Failed to update favorite.',
        );
      });
    },
    [library],
  );

  const handleRemoveItem = useCallback(
    (id: string) => {
      const prevLibrary = library;
      const prevHistory = history;

      setLibrary((prev) => prev.filter((item) => item.id !== id));
      setHistory((prev) => prev.filter((entry) => entry.itemId !== id));
      setQueueIds((prev) => prev.filter((qId) => qId !== id));
      if (activeItemId === id) {
        stop();
        setActiveItemId(null);
        setIsPlayerExpanded(false);
      }

      void deleteLibraryItem(id).catch((err: unknown) => {
        setLibrary(prevLibrary);
        setHistory(prevHistory);
        setDbError(
          err instanceof Error ? err.message : 'Failed to remove item.',
        );
      });
    },
    [activeItemId, history, library, stop],
  );

  const handleClearLibrary = useCallback(() => {
    const prevLibrary = library;
    const prevHistory = history;

    stop();
    setActiveItemId(null);
    setIsPlayerExpanded(false);
    setLibrary([]);
    setHistory([]);
    setQueueIds([]);

    void clearLibraryDatabase().catch((err: unknown) => {
      setLibrary(prevLibrary);
      setHistory(prevHistory);
      setDbError(
        err instanceof Error ? err.message : 'Failed to clear library.',
      );
    });
  }, [history, library, stop]);

  const handleChangeTheme = useCallback(
    (nextTheme: ThemeMode) => {
      const prevTheme = theme;
      setTheme(nextTheme);
      void persistTheme(nextTheme).catch(() => {
        setTheme(prevTheme);
      });
    },
    [theme],
  );

  const handleClosePlayer = useCallback(() => {
    stop();
    setActiveItemId(null);
    setIsPlayerExpanded(false);
  }, [stop]);

  useMediaSession({
    activeItem,
    liveTrack,
    isPlaying,
    onPlay: play,
    onPause: pause,
    onNext: handleNext,
    onPrevious: handlePrevious,
    onStop: handleClosePlayer,
    onSeekTo: seekTo,
    getPlaybackPosition,
  });

  return (
    <>
      <div className="relative z-10 min-h-screen flex flex-col bg-neutral-50 text-neutral-900 dark:bg-[#0A0A0C] dark:text-[#F4F4F6]">
        <header className="h-14 border-b border-black/6 dark:border-white/6">
          <div className="max-w-5xl mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-8">
            <button
              type="button"
              onClick={() => setActiveTab('home')}
              className="inline-flex items-center gap-2.5 font-display text-base font-bold tracking-tight text-neutral-900 dark:text-[#F4F4F6] whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF3B4E] rounded-lg"
            >
              <span
                aria-hidden="true"
                className="w-7 h-7 rounded-full bg-[#E11D38] dark:bg-[#FF3B4E] text-white flex items-center justify-center shrink-0"
              >
                <svg
                  width="14"
                  height="14"
                  viewBox="0 0 24 24"
                  fill="currentColor"
                  aria-hidden="true"
                >
                  <path d="M8 5.14v14l11-7-11-7z" />
                </svg>
              </span>
              <span>Monolith</span>
            </button>

            <div className="flex items-center gap-2 shrink-0">
              <PWAInstallButton />
              <button
                type="button"
                onClick={() => setActiveTab('settings')}
                aria-label="Open settings and profile"
                aria-current={activeTab === 'settings' ? 'page' : undefined}
                className={`min-h-[44px] min-w-[44px] -mr-2 flex items-center justify-center rounded-full transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF3B4E] ${
                  activeTab === 'settings'
                    ? 'text-[#E11D38] dark:text-[#FF3B4E]'
                    : 'text-neutral-600 dark:text-neutral-300 hover:text-neutral-900 dark:hover:text-white'
                }`}
              >
                <span className="w-8 h-8 rounded-full bg-neutral-200 dark:bg-[#1B1B22] border border-black/8 dark:border-white/10 flex items-center justify-center">
                  <User size={16} strokeWidth={1.85} />
                </span>
              </button>
            </div>
          </div>
        </header>

        <main
          className={`flex-1 w-full max-w-5xl mx-auto px-4 sm:px-6 pt-6 ${
            activeItem ? 'pb-30' : 'pb-18'
          }`}
        >
          <OfflineBanner />
          {dbError && (
            <div
              role="alert"
              className="mb-6 flex items-center justify-between gap-3 p-3.5 rounded-2xl bg-red-500/10 border border-red-500/20 text-sm text-red-600 dark:text-red-400"
            >
              <div className="flex items-center gap-2.5">
                <AlertCircle size={18} className="shrink-0" />
                <span>{dbError}</span>
              </div>
              <button
                type="button"
                onClick={() => setDbError(null)}
                className="text-xs font-medium underline underline-offset-2 shrink-0"
              >
                Dismiss
              </button>
            </div>
          )}

          {isLoadingDb ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 py-4">
              {[0, 1, 2].map((slot) => (
                <div
                  key={slot}
                  className="rounded-2xl bg-white dark:bg-[#141418] border border-black/8 dark:border-white/8 overflow-hidden animate-pulse"
                >
                  <div className="aspect-video bg-neutral-200 dark:bg-white/6" />
                  <div className="p-3.5 space-y-2">
                    <div className="h-4 w-3/4 rounded bg-neutral-200 dark:bg-white/8" />
                    <div className="h-3 w-1/3 rounded bg-neutral-200 dark:bg-white/6" />
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <>
              {activeTab === 'home' && (
                <HomePage
                  library={library}
                  history={history}
                  activeItemId={activeItemId}
                  isPlaying={isPlaying}
                  onPlay={handlePlay}
                  onGoToAdd={() => setActiveTab('add')}
                />
              )}

              {activeTab === 'library' && (
                <LibraryPage
                  library={library}
                  activeItemId={activeItemId}
                  isPlaying={isPlaying}
                  onPlay={handlePlay}
                  onToggleFavorite={handleToggleFavorite}
                  onRemove={handleRemoveItem}
                  onGoToAdd={() => setActiveTab('add')}
                />
              )}

              {activeTab === 'add' && (
                <AddPage
                  library={library}
                  onAddItem={handleAddItem}
                  onPlayItem={(item) => handlePlay(item, [item, ...library])}
                  onGoToLibrary={() => setActiveTab('library')}
                />
              )}

              {activeTab === 'favorites' && (
                <FavoritesPage
                  library={library}
                  activeItemId={activeItemId}
                  isPlaying={isPlaying}
                  onPlay={handlePlay}
                  onToggleFavorite={handleToggleFavorite}
                  onRemove={handleRemoveItem}
                />
              )}

              {activeTab === 'settings' && (
                <SettingsPage
                  theme={theme}
                  libraryCount={library.length}
                  onChangeTheme={handleChangeTheme}
                  onClearLibrary={handleClearLibrary}
                />
              )}
            </>
          )}
        </main>

        {activeItem && (
          <MiniPlayer
            item={activeItem}
            liveTrack={liveTrack}
            isPlaying={isPlaying}
            isBuffering={isBuffering}
            autoplayBlocked={autoplayBlocked}
            onTogglePlayPause={() => {
              togglePlayPause();
              if (autoplayBlocked) {
                setIsPlayerExpanded(true);
              }
            }}
            onNext={handleNext}
            onPrevious={handlePrevious}
            onExpand={() => setIsPlayerExpanded(true)}
          />
        )}

        <BottomNav activeTab={activeTab} onSelectTab={setActiveTab} />
      </div>

      <PlayerStage
        containerRef={containerRef}
        activeItem={activeItem}
        liveTrack={liveTrack}
        isPlaying={isPlaying}
        autoplayBlocked={autoplayBlocked}
        isExpanded={isPlayerExpanded}
        playerError={playerError}
        onCollapse={() => setIsPlayerExpanded(false)}
        onClosePlayer={handleClosePlayer}
        onTogglePlayPause={togglePlayPause}
        onNext={handleNext}
        onPrevious={handlePrevious}
        onToggleFavorite={handleToggleFavorite}
      />
    </>
  );
}
