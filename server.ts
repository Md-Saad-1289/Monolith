import express from 'express';
import type {NextFunction, Request, Response} from 'express';
import fs from 'node:fs/promises';
import path from 'node:path';

type MediaType = 'video' | 'playlist';
type ThemeMode = 'dark' | 'light';

interface MediaItem {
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

interface HistoryEntry {
  itemId: string;
  playedAt: number;
}

interface DatabaseSchema {
  library: MediaItem[];
  history: HistoryEntry[];
  theme: ThemeMode;
}

const PORT = Number(process.env.PORT) || 3000;
const DATA_DIR = path.resolve(process.cwd(), 'data');
const DB_PATH = path.resolve(DATA_DIR, 'db.json');
const MAX_HISTORY_ENTRIES = 30;

const VIDEO_ID_REGEX = /^[a-zA-Z0-9_-]{11}$/;
const PLAYLIST_ID_REGEX = /^[a-zA-Z0-9_-]{10,}$/;
const SAFE_ID_REGEX = /^[a-zA-Z0-9_-]{3,120}$/;

const DEFAULT_DB: DatabaseSchema = {
  library: [],
  history: [],
  theme: 'dark',
};

function assertConfinedPath(targetPath: string): void {
  if (!targetPath.startsWith(DATA_DIR + path.sep)) {
    throw new Error('Invalid database file path.');
  }
}

function isSafeHttpsUrl(value: unknown): value is string {
  if (typeof value !== 'string' || value.length > 500) return false;
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

function sanitizeText(value: unknown, maxLen: number): string | undefined {
  if (typeof value !== 'string') return undefined;
  const trimmed = value.trim();
  if (!trimmed) return undefined;
  return trimmed.slice(0, maxLen);
}

let writeQueue: Promise<void> = Promise.resolve();

async function ensureDbFile(): Promise<void> {
  assertConfinedPath(DB_PATH);
  await fs.mkdir(DATA_DIR, {recursive: true});
  try {
    await fs.access(DB_PATH);
  } catch {
    await fs.writeFile(DB_PATH, JSON.stringify(DEFAULT_DB, null, 2), 'utf8');
  }
}

async function readDb(): Promise<DatabaseSchema> {
  await ensureDbFile();
  const raw = await fs.readFile(DB_PATH, 'utf8');
  try {
    const parsed = JSON.parse(raw) as Partial<DatabaseSchema>;
    return {
      library: Array.isArray(parsed.library) ? parsed.library : [],
      history: Array.isArray(parsed.history) ? parsed.history : [],
      theme: parsed.theme === 'light' ? 'light' : 'dark',
    };
  } catch {
    return {...DEFAULT_DB};
  }
}

async function mutateDb<T>(
  mutator: (db: DatabaseSchema) => {db: DatabaseSchema; result: T},
): Promise<T> {
  let outcome!: T;
  const nextWrite = writeQueue.then(async () => {
    const current = await readDb();
    const {db: updated, result} = mutator(current);
    assertConfinedPath(DB_PATH);
    const tempPath = path.resolve(
      DATA_DIR,
      `db.${process.pid}.${Date.now()}.tmp.json`,
    );
    assertConfinedPath(tempPath);
    await fs.writeFile(tempPath, JSON.stringify(updated, null, 2), 'utf8');
    await fs.rename(tempPath, DB_PATH);
    outcome = result;
  });

  writeQueue = nextWrite.catch(() => {});
  await nextWrite;
  return outcome;
}

function validateNewMediaItem(body: unknown): MediaItem | null {
  if (!body || typeof body !== 'object') return null;
  const input = body as Record<string, unknown>;

  const type = input.type;
  if (type !== 'video' && type !== 'playlist') return null;

  const videoId =
    typeof input.videoId === 'string' && VIDEO_ID_REGEX.test(input.videoId)
      ? input.videoId
      : undefined;
  const playlistId =
    typeof input.playlistId === 'string' &&
    PLAYLIST_ID_REGEX.test(input.playlistId)
      ? input.playlistId
      : undefined;

  if (type === 'video' && !videoId) return null;
  if (type === 'playlist' && !playlistId) return null;

  const id =
    typeof input.id === 'string' && SAFE_ID_REGEX.test(input.id)
      ? input.id
      : `${type}-${type === 'playlist' ? playlistId : videoId}-${Date.now()}`;

  const title =
    sanitizeText(input.title, 200) ??
    (type === 'playlist' ? 'YouTube Playlist' : 'YouTube Video');
  const author = sanitizeText(input.author, 120);

  const thumbnailUrl = isSafeHttpsUrl(input.thumbnailUrl)
    ? input.thumbnailUrl
    : videoId
      ? `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`
      : undefined;

  const url = isSafeHttpsUrl(input.url)
    ? input.url
    : type === 'playlist' && playlistId
      ? `https://www.youtube.com/playlist?list=${playlistId}`
      : `https://www.youtube.com/watch?v=${videoId}`;

  const addedAt =
    typeof input.addedAt === 'number' && Number.isFinite(input.addedAt)
      ? input.addedAt
      : Date.now();

  return {
    id,
    type,
    videoId,
    playlistId,
    title,
    author,
    thumbnailUrl,
    url,
    addedAt,
    isFavorite: Boolean(input.isFavorite),
    isCustomTitle: Boolean(input.isCustomTitle),
  };
}

async function startServer() {
  await ensureDbFile();

  const app = express();
  app.use(express.json({limit: '64kb'}));

  app.get('/api/db', async (_req: Request, res: Response, next: NextFunction) => {
    try {
      const db = await readDb();
      res.json(db);
    } catch (err) {
      next(err);
    }
  });

  app.post('/api/library', async (req: Request, res: Response, next: NextFunction) => {
    try {
      const validated = validateNewMediaItem(req.body);
      if (!validated) {
        res.status(400).json({error: 'Invalid media item payload.'});
        return;
      }

      const created = await mutateDb((db) => {
        const duplicate = db.library.find((existing) => {
          if (validated.type === 'playlist' && validated.playlistId) {
            return (
              existing.type === 'playlist' &&
              existing.playlistId === validated.playlistId
            );
          }
          if (validated.type === 'video' && validated.videoId) {
            return (
              existing.type === 'video' && existing.videoId === validated.videoId
            );
          }
          return false;
        });

        if (duplicate) {
          return {db, result: {item: duplicate, duplicate: true}};
        }

        const nextDb: DatabaseSchema = {
          ...db,
          library: [validated, ...db.library],
        };
        return {db: nextDb, result: {item: validated, duplicate: false}};
      });

      res.status(created.duplicate ? 200 : 201).json(created);
    } catch (err) {
      next(err);
    }
  });

  app.patch(
    '/api/library/:id',
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const id = req.params.id;
        if (!SAFE_ID_REGEX.test(id)) {
          res.status(400).json({error: 'Invalid item ID.'});
          return;
        }

        const body =
          req.body && typeof req.body === 'object'
            ? (req.body as Record<string, unknown>)
            : null;
        if (!body) {
          res.status(400).json({error: 'Invalid update payload.'});
          return;
        }

        const updatedItem = await mutateDb((db) => {
          let found: MediaItem | null = null;
          const nextLibrary = db.library.map((item) => {
            if (item.id !== id) return item;

            const nextItem: MediaItem = {...item};
            if (typeof body.isFavorite === 'boolean') {
              nextItem.isFavorite = body.isFavorite;
            }
            const nextTitle = sanitizeText(body.title, 200);
            if (nextTitle) {
              nextItem.title = nextTitle;
            }
            const nextAuthor = sanitizeText(body.author, 120);
            if (nextAuthor) {
              nextItem.author = nextAuthor;
            }
            if (isSafeHttpsUrl(body.thumbnailUrl)) {
              nextItem.thumbnailUrl = body.thumbnailUrl;
            }
            if (typeof body.isCustomTitle === 'boolean') {
              nextItem.isCustomTitle = body.isCustomTitle;
            }

            found = nextItem;
            return nextItem;
          });

          if (!found) {
            return {db, result: null};
          }

          return {db: {...db, library: nextLibrary}, result: found};
        });

        if (!updatedItem) {
          res.status(404).json({error: 'Media item not found.'});
          return;
        }

        res.json({item: updatedItem});
      } catch (err) {
        next(err);
      }
    },
  );

  app.delete(
    '/api/library/:id',
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const id = req.params.id;
        if (!SAFE_ID_REGEX.test(id)) {
          res.status(400).json({error: 'Invalid item ID.'});
          return;
        }

        const removed = await mutateDb((db) => {
          const exists = db.library.some((item) => item.id === id);
          if (!exists) return {db, result: false};
          return {
            db: {
              ...db,
              library: db.library.filter((item) => item.id !== id),
              history: db.history.filter((entry) => entry.itemId !== id),
            },
            result: true,
          };
        });

        if (!removed) {
          res.status(404).json({error: 'Media item not found.'});
          return;
        }

        res.json({ok: true});
      } catch (err) {
        next(err);
      }
    },
  );

  app.delete(
    '/api/library',
    async (_req: Request, res: Response, next: NextFunction) => {
      try {
        await mutateDb((db) => ({
          db: {...db, library: [], history: []},
          result: true,
        }));
        res.json({ok: true});
      } catch (err) {
        next(err);
      }
    },
  );

  app.post(
    '/api/history',
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const body =
          req.body && typeof req.body === 'object'
            ? (req.body as Record<string, unknown>)
            : null;
        const itemId = body?.itemId;
        if (typeof itemId !== 'string' || !SAFE_ID_REGEX.test(itemId)) {
          res.status(400).json({error: 'Invalid itemId.'});
          return;
        }

        const history = await mutateDb((db) => {
          const exists = db.library.some((item) => item.id === itemId);
          if (!exists) return {db, result: db.history};

          const filtered = db.history.filter((entry) => entry.itemId !== itemId);
          const nextHistory = [
            {itemId, playedAt: Date.now()},
            ...filtered,
          ].slice(0, MAX_HISTORY_ENTRIES);

          return {db: {...db, history: nextHistory}, result: nextHistory};
        });

        res.json({history});
      } catch (err) {
        next(err);
      }
    },
  );

  app.put('/api/theme', async (req: Request, res: Response, next: NextFunction) => {
    try {
      const body =
        req.body && typeof req.body === 'object'
          ? (req.body as Record<string, unknown>)
          : null;
      const theme = body?.theme;
      if (theme !== 'dark' && theme !== 'light') {
        res.status(400).json({error: 'Theme must be dark or light.'});
        return;
      }

      await mutateDb((db) => ({
        db: {...db, theme},
        result: theme,
      }));

      res.json({theme});
    } catch (err) {
      next(err);
    }
  });

  app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
    console.error(err);
    res.status(500).json({error: 'Internal server error.'});
  });

  if (process.env.NODE_ENV !== 'production') {
    const {createServer: createViteServer} = await import('vite');
    const vite = await createViteServer({
      server: {middlewareMode: true},
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
  });
}

void startServer();
