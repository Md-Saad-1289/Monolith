export type MediaType = 'video' | 'playlist';

export type TabId = 'home' | 'library' | 'add' | 'favorites' | 'settings';

export type ThemeMode = 'dark' | 'light';

export interface MediaItem {
  id: string;
  type: MediaType;
  videoId?: string;
  playlistId?: string;
  title: string;
  author?: string;
  thumbnailUrl?: string;
  url: string;
  addedAt: number;
  isFavorite: boolean;
  isCustomTitle?: boolean;
}

export interface HistoryEntry {
  itemId: string;
  playedAt: number;
}

export interface ParsedYouTubeLink {
  type: MediaType;
  videoId?: string;
  playlistId?: string;
  canonicalUrl: string;
  thumbnailUrl?: string;
  hasBothIds: boolean;
}
