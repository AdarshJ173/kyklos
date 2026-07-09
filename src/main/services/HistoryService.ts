import type Database from 'better-sqlite3'
import { randomUUID } from 'node:crypto'
import type { HistoryEntry } from '../../shared/models'

interface RawHistory {
  id: string
  url: string
  title: string
  favicon_url: string
  visited_at: number
  visit_count: number
}

function toModel(r: RawHistory): HistoryEntry {
  return {
    id: r.id,
    url: r.url,
    title: r.title,
    faviconUrl: r.favicon_url,
    visitedAt: r.visited_at,
    visitCount: r.visit_count
  }
}

export function addHistoryEntry(
  db: Database.Database,
  data: { url: string; title: string; faviconUrl?: string }
): void {
  // Skip browser-internal pages
  if (data.url.startsWith('aura:') || data.url.startsWith('about:')) return

  const now = Date.now()
  const existing = db.prepare('SELECT id, visit_count FROM history WHERE url = ?').get(data.url) as
    { id: string; visit_count: number } | undefined

  if (existing) {
    db.prepare(
      'UPDATE history SET title = ?, favicon_url = ?, visited_at = ?, visit_count = ? WHERE id = ?'
    ).run(data.title, data.faviconUrl ?? '', now, existing.visit_count + 1, existing.id)
    // Sync FTS
    db.prepare(
      "INSERT INTO history_fts(history_fts, rowid, title, url) VALUES('delete', (SELECT rowid FROM history WHERE id = ?), ?, ?)"
    ).run(existing.id, data.title, data.url)
    db.prepare(
      'INSERT INTO history_fts(rowid, id, title, url) VALUES((SELECT rowid FROM history WHERE id = ?), ?, ?, ?)'
    ).run(existing.id, existing.id, data.title, data.url)
  } else {
    const id = randomUUID()
    db.prepare(
      'INSERT INTO history (id, url, title, favicon_url, visited_at, visit_count) VALUES (?, ?, ?, ?, ?, 1)'
    ).run(id, data.url, data.title, data.faviconUrl ?? '', now)
    const rowid = (
      db.prepare('SELECT rowid FROM history WHERE id = ?').get(id) as { rowid: number }
    ).rowid
    db.prepare('INSERT INTO history_fts(rowid, id, title, url) VALUES(?, ?, ?, ?)').run(
      rowid,
      id,
      data.title,
      data.url
    )
  }
}

export function searchHistory(db: Database.Database, q: string, limit = 20): HistoryEntry[] {
  if (!q.trim()) {
    const rows = db
      .prepare('SELECT * FROM history ORDER BY visited_at DESC LIMIT ?')
      .all(limit) as RawHistory[]
    return rows.map(toModel)
  }

  // FTS search
  try {
    const rows = db
      .prepare(
        `SELECT h.* FROM history h
         JOIN history_fts f ON h.rowid = f.rowid
         WHERE history_fts MATCH ?
         ORDER BY h.visited_at DESC LIMIT ?`
      )
      .all(`${q}*`, limit) as RawHistory[]
    return rows.map(toModel)
  } catch {
    // FTS parse error — fall back to LIKE
    const pattern = `%${q}%`
    const rows = db
      .prepare(
        'SELECT * FROM history WHERE title LIKE ? OR url LIKE ? ORDER BY visited_at DESC LIMIT ?'
      )
      .all(pattern, pattern, limit) as RawHistory[]
    return rows.map(toModel)
  }
}

export function clearHistory(db: Database.Database): void {
  db.exec('DELETE FROM history; DELETE FROM history_fts;')
}
