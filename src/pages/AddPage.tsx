import {AlertCircle, Check, ClipboardPaste, Link2, Play, Plus, X} from 'lucide-react';
import {FormEvent, useEffect, useMemo, useState} from 'react';
import {MediaThumbnail} from '../components/MediaThumbnail';
import {MediaItem, MediaType} from '../types/music';
import {
  fetchYouTubeMetadata,
  getVideoThumbnailUrl,
  parseYouTubeUrl,
} from '../utils/youtube';

interface AddPageProps {
  library: MediaItem[];
  onAddItem: (item: MediaItem) => void;
  onPlayItem: (item: MediaItem) => void;
  onGoToLibrary: () => void;
}

export function AddPage({
  library,
  onAddItem,
  onPlayItem,
  onGoToLibrary,
}: AddPageProps) {
  const [urlInput, setUrlInput] = useState('');
  const [overrideType, setOverrideType] = useState<MediaType | null>(null);
  const [customTitle, setCustomTitle] = useState('');
  const [fetchedAuthor, setFetchedAuthor] = useState<string | undefined>(undefined);
  const [fetchedThumb, setFetchedThumb] = useState<string | undefined>(undefined);
  const [isFetchingMeta, setIsFetchingMeta] = useState(false);
  const [addedItem, setAddedItem] = useState<MediaItem | null>(null);
  const [clipboardError, setClipboardError] = useState<string | null>(null);

  const parsed = useMemo(() => parseYouTubeUrl(urlInput), [urlInput]);

  const effectiveType: MediaType | undefined = parsed
    ? overrideType ?? parsed.type
    : undefined;

  const canonicalUrl = useMemo(() => {
    if (!parsed || !effectiveType) return '';
    if (effectiveType === 'playlist' && parsed.playlistId) {
      return `https://www.youtube.com/playlist?list=${parsed.playlistId}`;
    }
    if (parsed.videoId) {
      return `https://www.youtube.com/watch?v=${parsed.videoId}`;
    }
    return parsed.canonicalUrl;
  }, [parsed, effectiveType]);

  const existingDuplicate = useMemo(() => {
    if (!parsed || !effectiveType) return undefined;
    return library.find((item) => {
      if (effectiveType === 'playlist' && parsed.playlistId) {
        return item.type === 'playlist' && item.playlistId === parsed.playlistId;
      }
      if (effectiveType === 'video' && parsed.videoId) {
        return item.type === 'video' && item.videoId === parsed.videoId;
      }
      return false;
    });
  }, [library, parsed, effectiveType]);

  useEffect(() => {
    setOverrideType(null);
    setAddedItem(null);
    setClipboardError(null);
  }, [urlInput]);

  useEffect(() => {
    if (!parsed || !canonicalUrl) {
      setCustomTitle('');
      setFetchedAuthor(undefined);
      setFetchedThumb(undefined);
      setIsFetchingMeta(false);
      return;
    }

    const controller = new AbortController();
    setIsFetchingMeta(true);
    setCustomTitle('');
    setFetchedAuthor(undefined);
    setFetchedThumb(
      parsed.videoId ? getVideoThumbnailUrl(parsed.videoId) : undefined,
    );

    void fetchYouTubeMetadata(canonicalUrl, controller.signal).then((meta) => {
      if (controller.signal.aborted) return;
      setIsFetchingMeta(false);
      if (meta.title) {
        setCustomTitle(meta.title);
      }
      if (meta.author) {
        setFetchedAuthor(meta.author);
      }
      if (meta.thumbnailUrl && !parsed.videoId) {
        setFetchedThumb(meta.thumbnailUrl);
      }
    });

    return () => controller.abort();
  }, [canonicalUrl, parsed]);

  const handlePasteFromClipboard = async () => {
    setClipboardError(null);
    try {
      const text = await navigator.clipboard.readText();
      if (text) {
        setUrlInput(text);
      } else {
        setClipboardError('Clipboard is empty.');
      }
    } catch {
      setClipboardError('Clipboard permission denied. Paste manually with Ctrl+V or long-press.');
    }
  };

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (!parsed || !effectiveType || existingDuplicate) return;

    const trimmedTitle = customTitle.trim();
    const defaultTitle =
      effectiveType === 'playlist' ? 'YouTube Playlist' : 'YouTube Video';

    const newItem: MediaItem = {
      id: `${effectiveType}-${
        effectiveType === 'playlist' ? parsed.playlistId : parsed.videoId
      }-${Date.now()}`,
      type: effectiveType,
      videoId: parsed.videoId,
      playlistId: parsed.playlistId,
      title: trimmedTitle || defaultTitle,
      author: fetchedAuthor,
      thumbnailUrl:
        fetchedThumb ||
        (parsed.videoId ? getVideoThumbnailUrl(parsed.videoId) : undefined),
      url: canonicalUrl,
      addedAt: Date.now(),
      isFavorite: false,
      isCustomTitle: Boolean(trimmedTitle),
    };

    onAddItem(newItem);
    setAddedItem(newItem);
    setUrlInput('');
    setCustomTitle('');
  };

  const hasInvalidInput = urlInput.trim().length > 0 && !parsed;

  return (
    <div className="max-w-xl mx-auto space-y-6">
      <div>
        <h2 className="text-lg font-semibold tracking-tight text-neutral-900 dark:text-[#F4F4F6]">
          Add from YouTube
        </h2>
        <p className="text-sm text-neutral-500 dark:text-[#9A9AA6] mt-1">
          Paste a YouTube or YouTube Music video or playlist share URL.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="relative flex items-center">
          <Link2
            size={18}
            className="absolute left-3.5 text-neutral-400 dark:text-neutral-500 pointer-events-none"
          />
          <input
            type="url"
            inputMode="url"
            value={urlInput}
            onChange={(e) => setUrlInput(e.target.value)}
            placeholder="https://youtu.be/... or youtube.com/playlist?list=..."
            aria-label="YouTube video or playlist URL"
            className="w-full h-12 pl-10 pr-24 rounded-2xl bg-white dark:bg-[#141418] border border-black/10 dark:border-white/10 text-sm text-neutral-900 dark:text-[#F4F4F6] placeholder:text-neutral-400 dark:placeholder:text-neutral-600 focus:outline-none focus:ring-2 focus:ring-[#FF3B4E]"
          />
          <div className="absolute right-1.5 flex items-center">
            {urlInput ? (
              <button
                type="button"
                onClick={() => setUrlInput('')}
                aria-label="Clear URL"
                className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-neutral-400 hover:text-neutral-800 dark:hover:text-white transition-colors"
              >
                <X size={17} />
              </button>
            ) : (
              <button
                type="button"
                onClick={handlePasteFromClipboard}
                className="min-h-[36px] px-3 inline-flex items-center gap-1.5 rounded-xl bg-neutral-100 dark:bg-white/8 text-xs font-medium text-neutral-700 dark:text-neutral-200 hover:bg-neutral-200 dark:hover:bg-white/12 transition-colors whitespace-nowrap"
              >
                <ClipboardPaste size={14} />
                <span>Paste</span>
              </button>
            )}
          </div>
        </div>

        {clipboardError && (
          <p className="flex items-center gap-2 text-xs text-neutral-500 dark:text-[#9A9AA6]">
            <AlertCircle size={14} className="shrink-0" />
            <span>{clipboardError}</span>
          </p>
        )}

        {hasInvalidInput && (
          <div
            role="alert"
            className="flex items-center gap-2.5 p-3.5 rounded-2xl bg-red-500/10 border border-red-500/20 text-sm text-red-600 dark:text-red-400"
          >
            <AlertCircle size={18} className="shrink-0" />
            <span>Enter a valid YouTube video or playlist link.</span>
          </div>
        )}

        {parsed && effectiveType && (
          <div className="p-4 rounded-2xl bg-white dark:bg-[#141418] border border-black/8 dark:border-white/8 space-y-4">
            <div className="flex items-center gap-3.5">
              <MediaThumbnail
                src={fetchedThumb}
                alt={customTitle || 'YouTube preview'}
                type={effectiveType}
                className="w-24 h-16 rounded-xl shrink-0"
                iconSize={22}
              />
              <div className="min-w-0 flex-1">
                <p className="text-xs font-medium text-[#E11D38] dark:text-[#FF3B4E]">
                  {effectiveType === 'playlist'
                    ? 'Playlist detected'
                    : 'Video detected'}
                  {isFetchingMeta ? ' · Fetching details...' : ''}
                </p>
                <p className="text-sm font-semibold text-neutral-900 dark:text-[#F4F4F6] truncate mt-0.5">
                  {customTitle ||
                    (effectiveType === 'playlist'
                      ? 'YouTube Playlist'
                      : 'YouTube Video')}
                </p>
                {fetchedAuthor && (
                  <p className="text-xs text-neutral-500 dark:text-[#9A9AA6] truncate mt-0.5">
                    {fetchedAuthor}
                  </p>
                )}
              </div>
            </div>

            {parsed.hasBothIds && (
              <div className="flex items-center justify-between gap-3 pt-1">
                <span className="text-xs text-neutral-500 dark:text-[#9A9AA6]">
                  Link includes both a video and a playlist
                </span>
                <div className="inline-flex items-center gap-1 p-0.5 rounded-lg bg-neutral-100 dark:bg-white/6">
                  {(['playlist', 'video'] as const).map((typeOption) => (
                    <button
                      key={typeOption}
                      type="button"
                      onClick={() => setOverrideType(typeOption)}
                      className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                        effectiveType === typeOption
                          ? 'bg-white dark:bg-[#22222A] text-neutral-900 dark:text-white shadow-xs'
                          : 'text-neutral-600 dark:text-[#9A9AA6]'
                      }`}
                    >
                      {typeOption === 'playlist' ? 'Playlist' : 'Video'}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div>
              <label
                htmlFor="media-title-input"
                className="block text-xs font-medium text-neutral-500 dark:text-[#9A9AA6] mb-1.5"
              >
                Title
              </label>
              <input
                id="media-title-input"
                type="text"
                value={customTitle}
                onChange={(e) => setCustomTitle(e.target.value)}
                placeholder={
                  effectiveType === 'playlist'
                    ? 'YouTube Playlist (auto-updates on play)'
                    : 'YouTube Video (auto-updates on play)'
                }
                className="w-full h-11 px-3.5 rounded-xl bg-neutral-100 dark:bg-[#0E0E12] border border-black/8 dark:border-white/8 text-sm text-neutral-900 dark:text-[#F4F4F6] placeholder:text-neutral-400 dark:placeholder:text-neutral-600 focus:outline-none focus:ring-2 focus:ring-[#FF3B4E]"
              />
            </div>

            {existingDuplicate ? (
              <div className="flex items-center justify-between gap-3 p-3 rounded-xl bg-neutral-100 dark:bg-white/5 text-sm">
                <span className="text-neutral-600 dark:text-[#9A9AA6]">
                  Already saved in your library.
                </span>
                <button
                  type="button"
                  onClick={() => onPlayItem(existingDuplicate)}
                  className="min-h-[38px] px-3.5 inline-flex items-center gap-1.5 rounded-lg bg-[#E11D38] dark:bg-[#FF3B4E] text-white text-xs font-medium whitespace-nowrap"
                >
                  <Play size={14} fill="currentColor" />
                  <span>Play</span>
                </button>
              </div>
            ) : (
              <button
                type="submit"
                className="w-full h-12 inline-flex items-center justify-center gap-2 rounded-xl bg-[#E11D38] dark:bg-[#FF3B4E] text-white text-sm font-semibold hover:opacity-90 transition-opacity focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF3B4E]"
              >
                <Plus size={18} />
                <span>Add to Library</span>
              </button>
            )}
          </div>
        )}
      </form>

      {addedItem && (
        <div className="p-4 rounded-2xl bg-white dark:bg-[#141418] border border-emerald-500/30 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-7 h-7 rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
              <Check size={16} />
            </span>
            <p className="text-sm font-medium text-neutral-900 dark:text-[#F4F4F6] truncate">
              Added &ldquo;{addedItem.title}&rdquo;
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onGoToLibrary}
              className="min-h-[40px] px-3.5 rounded-xl bg-neutral-100 dark:bg-white/8 text-xs font-medium text-neutral-800 dark:text-neutral-200 hover:bg-neutral-200 dark:hover:bg-white/12 transition-colors whitespace-nowrap"
            >
              View Library
            </button>
            <button
              type="button"
              onClick={() => onPlayItem(addedItem)}
              className="min-h-[40px] px-3.5 inline-flex items-center gap-1.5 rounded-xl bg-[#E11D38] dark:bg-[#FF3B4E] text-white text-xs font-medium hover:opacity-90 transition-opacity whitespace-nowrap"
            >
              <Play size={14} fill="currentColor" />
              <span>Play Now</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
