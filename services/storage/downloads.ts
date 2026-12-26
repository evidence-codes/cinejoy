import * as SQLite from 'expo-sqlite';
import type { DownloadItem, DownloadStatus } from '@/types/media';

const DB_NAME = 'cinejoy.db';
let dbPromise: Promise<SQLite.SQLiteDatabase> | undefined;

async function database() {
  if (!dbPromise) {
    dbPromise = SQLite.openDatabaseAsync(DB_NAME).then(async (db) => {
      await db.execAsync(`
        CREATE TABLE IF NOT EXISTS downloads (
          id TEXT PRIMARY KEY NOT NULL,
          title TEXT NOT NULL,
          sourceUrl TEXT NOT NULL,
          localUri TEXT,
          sourceKind TEXT NOT NULL DEFAULT 'file',
          status TEXT NOT NULL,
          bytesWritten INTEGER NOT NULL DEFAULT 0,
          bytesTotal INTEGER,
          durationSeconds REAL,
          positionSeconds REAL NOT NULL DEFAULT 0,
          createdAt INTEGER NOT NULL,
          lastWatchedAt INTEGER,
          error TEXT
        );
        CREATE INDEX IF NOT EXISTS downloads_created_idx ON downloads(createdAt DESC);
      `);
      return db;
    }).catch((error) => {
      dbPromise = undefined;
      throw error;
    });
  }
  return dbPromise;
}

type Row = {
  id: string; title: string; sourceUrl: string; localUri: string | null;
  sourceKind: 'file' | 'hls'; status: DownloadStatus;
  bytesWritten: number; bytesTotal: number | null; durationSeconds: number | null;
  positionSeconds: number; createdAt: number; lastWatchedAt: number | null; error: string | null;
};
const fromRow = (r: Row): DownloadItem => ({...r});

export async function listDownloads(): Promise<DownloadItem[]> {
  const db = await database();
  const rows = await db.getAllAsync<Row>('SELECT * FROM downloads ORDER BY createdAt DESC');
  return rows.map(fromRow);
}

export async function upsertDownload(item: DownloadItem): Promise<void> {
  const db = await database();
  await db.runAsync(
    `INSERT INTO downloads
      (id,title,sourceUrl,localUri,sourceKind,status,bytesWritten,bytesTotal,durationSeconds,positionSeconds,createdAt,lastWatchedAt,error)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)
      ON CONFLICT(id) DO UPDATE SET
      title=excluded.title, sourceUrl=excluded.sourceUrl, localUri=excluded.localUri,
      sourceKind=excluded.sourceKind, status=excluded.status, bytesWritten=excluded.bytesWritten,
      bytesTotal=excluded.bytesTotal, durationSeconds=excluded.durationSeconds,
      positionSeconds=excluded.positionSeconds, lastWatchedAt=excluded.lastWatchedAt, error=excluded.error`,
    item.id,item.title,item.sourceUrl,item.localUri,item.sourceKind,item.status,item.bytesWritten,
    item.bytesTotal,item.durationSeconds,item.positionSeconds,item.createdAt,item.lastWatchedAt,item.error,
  );
}

export async function patchDownload(id: string, patch: Partial<DownloadItem>): Promise<void> {
  const current = (await listDownloads()).find((item) => item.id === id);
  if (!current) return;
  await upsertDownload({...current, ...patch, id});
}

export async function removeDownload(id: string): Promise<void> {
  const db = await database();
  await db.runAsync('DELETE FROM downloads WHERE id = ?', id);
}

export async function recoverInterruptedDownloads(): Promise<void> {
  const db = await database();
  await db.runAsync(
    "UPDATE downloads SET status = 'failed', error = 'App closed before this transfer finished. Retry the download.' WHERE status IN ('queued','downloading')",
  );
}
