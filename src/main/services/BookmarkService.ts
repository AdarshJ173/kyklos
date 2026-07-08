import type Database from 'better-sqlite3'
import { randomUUID } from 'node:crypto'
import type { Bookmark } from '../../shared/models'
import { embed, vecToBuffer } from './EmbeddingService'

interface RawBookmark {
  id: string
  url: string
  title: string
  description: string
  tags: string
  favicon_url: string
  created_at: number
  updated_at: number
}

function toModel(r: RawBookmark): Bookmark {
  return {
    id: r.id,
    url: r.url,
    title: r.title,
    description: r.description,
    tags: JSON.parse(r.tags) as string[],
    faviconUrl: r.favicon_url,
    createdAt: r.created_at,
    updatedAt: r.updated_at,
  }
}

export async function addBookmark(
  db: Database.Database,
  data: { url: string; title: string; description?: string; tags?: string[]; faviconUrl?: string },
): Promise<Bookmark> {
  const id = randomUUID()
  const now = Date.now()
  const tags = JSON.stringify(data.tags ?? [])

  db.prepare(
    `INSERT INTO bookmarks (id, url, title, description, tags, favicon_url, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
  ).run(id, data.url, data.title, data.description ?? '', tags, data.faviconUrl ?? '', now, now)

  // Compute and store embedding asynchronously (don't block caller)
  const text = `${data.title} ${data.description ?? ''} ${data.url}`
  embed(text)
    .then((vec) => {
      db.prepare(
        `INSERT OR REPLACE INTO bookmark_embeddings (bookmark_id, embedding, dims)
         VALUES (?, ?, ?)`,
      ).run(id, vecToBuffer(vec), vec.length)
    })
    .catch(() => {/* No API key yet — embedding will be missing but that's ok */})

  const row = db.prepare('SELECT * FROM bookmarks WHERE id = ?').get(id) as RawBookmark
  return toModel(row)
}

export function listBookmarks(db: Database.Database): Bookmark[] {
  const rows = db
    .prepare('SELECT * FROM bookmarks ORDER BY created_at DESC')
    .all() as RawBookmark[]
  return rows.map(toModel)
}

export function removeBookmark(db: Database.Database, id: string): void {
  db.prepare('DELETE FROM bookmarks WHERE id = ?').run(id)
}

export function isBookmarked(db: Database.Database, url: string): boolean {
  const row = db.prepare('SELECT id FROM bookmarks WHERE url = ?').get(url)
  return row != null
}
