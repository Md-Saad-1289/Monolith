import {MediaType, ParsedYouTubeLink} from '../types/music';

const VIDEO_ID_REGEX = /^[a-zA-Z0-9_-]{11}$/;
const PLAYLIST_ID_REGEX = /^[a-zA-Z0-9_-]{10,}$/;

export function getVideoThumbnailUrl(videoId: string): string {
  return `https://i.ytimg.com/vi/${videoId}/mqdefault.jpg`;
}

export function parseYouTubeUrl(rawInput: string): ParsedYouTubeLink | null {
  const trimmed = rawInput.trim();
  if (!trimmed) {
    return null;
  }

  const normalized = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;

  let parsed: URL;
  try {
    parsed = new URL(normalized);
  } catch {
    return null;
  }

  const host = parsed.hostname.replace(/^www\./i, '').toLowerCase();
  const isYouTubeDomain =
    host === 'youtube.com' ||
    host === 'm.youtube.com' ||
    host === 'music.youtube.com' ||
    host === 'youtu.be' ||
    host === 'youtube-nocookie.com';

  if (!isYouTubeDomain) {
    return null;
  }

  let videoId: string | undefined;
  let playlistId: string | undefined;

  const listParam = parsed.searchParams.get('list')?.trim();
  if (listParam && PLAYLIST_ID_REGEX.test(listParam)) {
    playlistId = listParam;
  }

  if (host === 'youtu.be') {
    const segment = parsed.pathname.split('/').filter(Boolean)[0];
    if (segment && VIDEO_ID_REGEX.test(segment)) {
      videoId = segment;
    }
  } else {
    const vParam = parsed.searchParams.get('v')?.trim();
    if (vParam && VIDEO_ID_REGEX.test(vParam)) {
      videoId = vParam;
    } else {
      const segments = parsed.pathname.split('/').filter(Boolean);
      if (segments.length >= 2 && ['shorts', 'embed', 'live', 'v'].includes(segments[0])) {
        if (VIDEO_ID_REGEX.test(segments[1])) {
          videoId = segments[1];
        }
      }
    }
  }

  const isExplicitPlaylistPath = parsed.pathname.startsWith('/playlist');

  if (!videoId && !playlistId) {
    return null;
  }

  // Determine link type automatically:
  // - /playlist path -> playlist
  // - list param without videoId -> playlist
  // - both videoId and list param -> playlist when list is a standard playlist (not RD mix), else video
  let type: MediaType = 'video';
  if (isExplicitPlaylistPath || (!videoId && playlistId)) {
    type = 'playlist';
  } else if (playlistId && !playlistId.startsWith('RD')) {
    type = 'playlist';
  }

  const canonicalUrl =
    type === 'playlist' && playlistId
      ? `https://www.youtube.com/playlist?list=${playlistId}`
      : `https://www.youtube.com/watch?v=${videoId}`;

  return {
    type,
    videoId,
    playlistId,
    canonicalUrl,
    thumbnailUrl: videoId ? getVideoThumbnailUrl(videoId) : undefined,
    hasBothIds: Boolean(videoId && playlistId),
  };
}

export interface OEmbedMetadata {
  title?: string;
  author?: string;
  thumbnailUrl?: string;
}

export async function fetchYouTubeMetadata(
  canonicalUrl: string,
  signal?: AbortSignal,
): Promise<OEmbedMetadata> {
  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 3500);

    if (signal) {
      signal.addEventListener('abort', () => controller.abort(), {once: true});
    }

    const response = await fetch(
      `https://noembed.com/embed?url=${encodeURIComponent(canonicalUrl)}`,
      {signal: controller.signal},
    );
    clearTimeout(timeoutId);

    if (!response.ok) {
      return {};
    }

    const data = (await response.json()) as {
      title?: string;
      author_name?: string;
      thumbnail_url?: string;
      error?: string;
    };

    if (data.error) {
      return {};
    }

    return {
      title: typeof data.title === 'string' && data.title.trim() ? data.title.trim() : undefined,
      author:
        typeof data.author_name === 'string' && data.author_name.trim()
          ? data.author_name.trim()
          : undefined,
      thumbnailUrl:
        typeof data.thumbnail_url === 'string' && data.thumbnail_url.startsWith('http')
          ? data.thumbnail_url
          : undefined,
    };
  } catch {
    return {};
  }
}
