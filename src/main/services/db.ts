import Database from 'better-sqlite3'
import { app } from 'electron'
import { join } from 'node:path'
import { mkdirSync } from 'node:fs'

let db: Database.Database | null = null

export function openDb(): Database.Database {
  if (db) return db

  const dataDir = app.getPath('userData')
  mkdirSync(dataDir, { recursive: true })
  const dbPath = join(dataDir, 'aura.db')

  db = new Database(dbPath)
  db.pragma('journal_mode = WAL')
  db.pragma('foreign_keys = ON')
  db.pragma('synchronous = NORMAL')

  runMigrations(db)
  return db
}

export function getDb(): Database.Database {
  if (!db) throw new Error('DB not initialized — call openDb() first')
  return db
}

function runMigrations(db: Database.Database): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS schema_version (
      version INTEGER PRIMARY KEY
    );
  `)

  const row = db.prepare('SELECT MAX(version) as v FROM schema_version').get() as {
    v: number | null
  }
  const current = row?.v ?? 0

  if (current < 1) {
    db.exec(`
      -- Bookmarks
      CREATE TABLE IF NOT EXISTS bookmarks (
        id          TEXT PRIMARY KEY,
        url         TEXT NOT NULL,
        title       TEXT NOT NULL DEFAULT '',
        description TEXT NOT NULL DEFAULT '',
        tags        TEXT NOT NULL DEFAULT '[]',
        favicon_url TEXT NOT NULL DEFAULT '',
        created_at  INTEGER NOT NULL,
        updated_at  INTEGER NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_bookmarks_url ON bookmarks(url);

      -- History
      CREATE TABLE IF NOT EXISTS history (
        id          TEXT PRIMARY KEY,
        url         TEXT NOT NULL,
        title       TEXT NOT NULL DEFAULT '',
        favicon_url TEXT NOT NULL DEFAULT '',
        visited_at  INTEGER NOT NULL,
        visit_count INTEGER NOT NULL DEFAULT 1
      );
      CREATE UNIQUE INDEX IF NOT EXISTS idx_history_url ON history(url);
      CREATE INDEX IF NOT EXISTS idx_history_visited ON history(visited_at DESC);

      -- History FTS
      CREATE VIRTUAL TABLE IF NOT EXISTS history_fts USING fts5(
        id UNINDEXED,
        title,
        url,
        content='history',
        content_rowid='rowid'
      );

      -- Downloads
      CREATE TABLE IF NOT EXISTS downloads (
        id             TEXT PRIMARY KEY,
        url            TEXT NOT NULL,
        filename       TEXT NOT NULL,
        save_path      TEXT NOT NULL DEFAULT '',
        state          TEXT NOT NULL DEFAULT 'progressing',
        received_bytes INTEGER NOT NULL DEFAULT 0,
        total_bytes    INTEGER NOT NULL DEFAULT 0,
        started_at     INTEGER NOT NULL
      );

      -- Settings (key-value)
      CREATE TABLE IF NOT EXISTS settings (
        key   TEXT PRIMARY KEY,
        value TEXT NOT NULL
      );

      -- Embeddings (flat float32 blob per bookmark)
      CREATE TABLE IF NOT EXISTS bookmark_embeddings (
        bookmark_id TEXT PRIMARY KEY REFERENCES bookmarks(id) ON DELETE CASCADE,
        embedding   BLOB NOT NULL,
        model       TEXT NOT NULL DEFAULT 'openai/text-embedding-3-small',
        dims        INTEGER NOT NULL DEFAULT 1536
      );

      INSERT INTO schema_version VALUES (1);
    `)
  }

  if (current < 2) {
    db.exec(`
      -- Passwords Table
      CREATE TABLE IF NOT EXISTS passwords (
        id          TEXT PRIMARY KEY,
        url         TEXT NOT NULL,
        username    TEXT NOT NULL,
        password    TEXT NOT NULL,
        created_at  INTEGER NOT NULL
      );
      INSERT OR REPLACE INTO schema_version VALUES (2);
    `)
  }
}
