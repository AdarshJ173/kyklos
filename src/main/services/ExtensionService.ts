import { session } from 'electron'
import type Database from 'better-sqlite3'

export interface ExtensionModel {
  id: string
  name: string
  version: string
  description: string
  path: string
  enabled: boolean
}

let dbInstance: Database.Database | null = null

export function initExtensionService(db: Database.Database): void {
  dbInstance = db
  db.exec(`
    CREATE TABLE IF NOT EXISTS user_extensions (
      id          TEXT PRIMARY KEY,
      path        TEXT NOT NULL,
      enabled     INTEGER NOT NULL DEFAULT 1
    );
  `)

  // Load all enabled extensions on startup
  loadAllExtensions()
}

async function loadAllExtensions(): Promise<void> {
  if (!dbInstance) return
  try {
    const rows = dbInstance.prepare('SELECT id, path FROM user_extensions WHERE enabled = 1').all() as {
      id: string
      path: string
    }[]

    const defaultSess = session.defaultSession
    const tabSess = session.fromPartition('persist:default')

    for (const row of rows) {
      try {
        console.log(`[Extensions] Loading extension from: ${row.path}`)
        await defaultSess.extensions.loadExtension(row.path)
        await tabSess.extensions.loadExtension(row.path)
      } catch (err) {
        console.error(`[Extensions] Failed to load extension from ${row.path}:`, err)
      }
    }
  } catch (err) {
    console.error('[Extensions] Error loading extensions on startup:', err)
  }
}

export async function loadLocalExtension(extensionPath: string): Promise<ExtensionModel> {
  if (!dbInstance) throw new Error('ExtensionService not initialized')

  const defaultSess = session.defaultSession
  const tabSess = session.fromPartition('persist:default')

  // Load in Electron sessions
  const extDefault = await defaultSess.extensions.loadExtension(extensionPath)
  try {
    await tabSess.extensions.loadExtension(extensionPath)
  } catch {
    // Ignore partition duplicate loads if any
  }

  const manifest = extDefault.manifest as any
  const extId = extDefault.id
  const name = extDefault.name
  const version = extDefault.version
  const description = manifest?.description ?? ''

  // Save to SQLite
  dbInstance
    .prepare('INSERT OR REPLACE INTO user_extensions (id, path, enabled) VALUES (?, ?, 1)')
    .run(extId, extensionPath)

  return {
    id: extId,
    name,
    version,
    description,
    path: extensionPath,
    enabled: true
  }
}

export function unloadExtension(id: string): void {
  if (!dbInstance) return
  const defaultSess = session.defaultSession
  const tabSess = session.fromPartition('persist:default')

  try {
    defaultSess.extensions.removeExtension(id)
    tabSess.extensions.removeExtension(id)
  } catch {}

  // Delete from SQLite
  dbInstance.prepare('DELETE FROM user_extensions WHERE id = ?').run(id)
}

export async function toggleExtension(id: string, enabled: boolean): Promise<void> {
  if (!dbInstance) return

  // Update in SQLite
  dbInstance
    .prepare('UPDATE user_extensions SET enabled = ? WHERE id = ?')
    .run(enabled ? 1 : 0, id)

  const defaultSess = session.defaultSession
  const tabSess = session.fromPartition('persist:default')

  if (enabled) {
    // Reload extension
    const row = dbInstance.prepare('SELECT path FROM user_extensions WHERE id = ?').get(id) as {
      path: string
    } | undefined
    if (row) {
      await defaultSess.extensions.loadExtension(row.path)
      await tabSess.extensions.loadExtension(row.path)
    }
  } else {
    // Unload extension
    try {
      defaultSess.extensions.removeExtension(id)
      tabSess.extensions.removeExtension(id)
    } catch {}
  }
}

export function listExtensions(): ExtensionModel[] {
  if (!dbInstance) return []

  const defaultSess = session.defaultSession
  const loadedExts = defaultSess.extensions.getAllExtensions()

  const dbRows = dbInstance.prepare('SELECT * FROM user_extensions').all() as {
    id: string
    path: string
    enabled: number
  }[]

  const models: ExtensionModel[] = []

  for (const row of dbRows) {
    const live = loadedExts.find((e) => e.id === row.id)
    const manifest = live?.manifest as any
    models.push({
      id: row.id,
      name: live?.name ?? `Extension (${row.id.slice(0, 6)})`,
      version: live?.version ?? '1.0.0',
      description: manifest?.description ?? '',
      path: row.path,
      enabled: row.enabled === 1
    })
  }

  return models
}
