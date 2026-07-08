import type Database from 'better-sqlite3'
import type { SearchResult } from '../../shared/models'
import { embed, cosineSim, bufferToVec } from './EmbeddingService'

interface RawHistoryRow {
  id: string
  url: string
  title: string
  favicon_url: string
  visit_count: number
}

interface RawBookmarkRow {
  id: string
  url: string
  title: string
  description: string
  favicon_url: string
}

interface RawEmbeddingRow {
  bookmark_id: string
  embedding: Buffer
}

export async function semanticSearch(
  db: Database.Database,
  query: string,
): Promise<SearchResult[]> {
  let queryVec: Float32Array
  try {
    queryVec = await embed(query)
  } catch {
    // No API key or network error — fall back to fuzzy only
    return fuzzySearch(db, query)
  }

  // Load all bookmark embeddings and rank by cosine similarity
  const rows = db
    .prepare('SELECT bookmark_id, embedding FROM bookmark_embeddings')
    .all() as RawEmbeddingRow[]

  const bookmarkRows = db
    .prepare('SELECT id, url, title, description, favicon_url FROM bookmarks')
    .all() as RawBookmarkRow[]

  const bookmarkMap = new Map(bookmarkRows.map((b) => [b.id, b]))

  const scored = rows
    .map((row) => {
      const vec = bufferToVec(row.embedding)
      const score = cosineSim(queryVec, vec)
      const bm = bookmarkMap.get(row.bookmark_id)
      if (!bm) return null
      return { score, bm }
    })
    .filter(Boolean)
    .sort((a, b) => b!.score - a!.score)
    .slice(0, 10)

  const results: SearchResult[] = scored.map((s) => ({
    id: s!.bm.id,
    type: 'bookmark',
    url: s!.bm.url,
    title: s!.bm.title,
    description: s!.bm.description,
    faviconUrl: s!.bm.favicon_url,
    score: s!.score,
  }))

  // Merge with fuzzy results
  const fuzzy = fuzzySearch(db, query)
  const seen = new Set(results.map((r) => r.url))
  for (const f of fuzzy) {
    if (!seen.has(f.url)) results.push(f)
  }

  return results.slice(0, 15)
}

export function fuzzySearch(db: Database.Database, query: string): SearchResult[] {
  if (!query.trim()) return []

  const q = query.trim().toLowerCase()
  const pattern = `%${q}%`

  const historyRows = db
    .prepare(
      `SELECT id, url, title, favicon_url, visit_count FROM history
       WHERE lower(title) LIKE ? OR lower(url) LIKE ?
       ORDER BY visit_count DESC LIMIT 10`,
    )
    .all(pattern, pattern) as RawHistoryRow[]

  const bookmarkRows = db
    .prepare(
      `SELECT id, url, title, description, favicon_url FROM bookmarks
       WHERE lower(title) LIKE ? OR lower(url) LIKE ? OR lower(description) LIKE ?
       LIMIT 5`,
    )
    .all(pattern, pattern, pattern) as RawBookmarkRow[]

  const results: SearchResult[] = [
    ...historyRows.map((h) => ({
      id: h.id,
      type: 'history' as const,
      url: h.url,
      title: h.title,
      description: '',
      faviconUrl: h.favicon_url,
      score: h.visit_count / 100,
    })),
    ...bookmarkRows.map((b) => ({
      id: b.id,
      type: 'bookmark' as const,
      url: b.url,
      title: b.title,
      description: b.description,
      faviconUrl: b.favicon_url,
      score: 0.5,
    })),
  ]

  return results
}
