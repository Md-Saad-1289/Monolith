import {HistoryEntry, MediaItem, ThemeMode} from '../types/music';

export interface DatabaseState {
  library: MediaItem[];
  history: HistoryEntry[];
  theme: ThemeMode;
}

async function requestJson<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, {
    headers: {
      'Content-Type': 'application/json',
      ...(init?.headers ?? {}),
    },
    ...init,
  });

  if (!response.ok) {
    let message = `Request failed (${response.status})`;
    try {
      const body = (await response.json()) as {error?: string};
      if (body.error) message = body.error;
    } catch {
      // Ignore parse errors
    }
    throw new Error(message);
  }

  return (await response.json()) as T;
}

export function fetchDatabase(): Promise<DatabaseState> {
  return requestJson<DatabaseState>('/api/db');
}

export function createLibraryItem(
  item: MediaItem,
): Promise<{item: MediaItem; duplicate: boolean}> {
  return requestJson<{item: MediaItem; duplicate: boolean}>('/api/library', {
    method: 'POST',
    body: JSON.stringify(item),
  });
}

export function updateLibraryItem(
  id: string,
  updates: Partial<
    Pick<MediaItem, 'isFavorite' | 'title' | 'author' | 'thumbnailUrl' | 'isCustomTitle'>
  >,
): Promise<{item: MediaItem}> {
  return requestJson<{item: MediaItem}>(`/api/library/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body: JSON.stringify(updates),
  });
}

export function deleteLibraryItem(id: string): Promise<{ok: boolean}> {
  return requestJson<{ok: boolean}>(`/api/library/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
}

export function clearLibraryDatabase(): Promise<{ok: boolean}> {
  return requestJson<{ok: boolean}>('/api/library', {
    method: 'DELETE',
  });
}

export function recordHistoryEntry(
  itemId: string,
): Promise<{history: HistoryEntry[]}> {
  return requestJson<{history: HistoryEntry[]}>('/api/history', {
    method: 'POST',
    body: JSON.stringify({itemId}),
  });
}

export function persistTheme(theme: ThemeMode): Promise<{theme: ThemeMode}> {
  return requestJson<{theme: ThemeMode}>('/api/theme', {
    method: 'PUT',
    body: JSON.stringify({theme}),
  });
}
