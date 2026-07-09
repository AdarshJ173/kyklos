import { promises as fs } from 'node:fs'
import { join } from 'node:path'
import { app, session } from 'electron'
import { ElectronBlocker } from '@ghostery/adblocker-electron'
import type Database from 'better-sqlite3'

let blockerInstance: ElectronBlocker | null = null

export async function initAdBlocker(db: Database.Database): Promise<void> {
  const cachePath = join(app.getPath('userData'), 'adblock_engine.bin')

  try {
    console.log('[AdBlocker] Initializing ad blocker engine...')
    blockerInstance = await ElectronBlocker.fromPrebuiltAdsAndTracking(fetch, {
      path: cachePath,
      read: fs.readFile,
      write: fs.writeFile
    })
    console.log('[AdBlocker] Blocker engine loaded successfully.')

    // Get current setting from DB
    const row = db.prepare("SELECT value FROM settings WHERE key = 'adBlockEnabled'").get() as
      | { value: string }
      | undefined
    let enabled = true // default to true
    if (row) {
      try {
        enabled = JSON.parse(row.value) !== false
      } catch {
        enabled = row.value !== 'false'
      }
    }

    if (enabled) {
      enableBlocking()
    } else {
      console.log('[AdBlocker] Blocker is disabled in user settings.')
    }
  } catch (err) {
    console.error('[AdBlocker] Failed to initialize blocker engine:', err)
  }
}

export function enableBlocking(): void {
  if (!blockerInstance) {
    console.warn('[AdBlocker] Cannot enable — engine not initialized')
    return
  }
  const tabSess = session.fromPartition('persist:default')

  try {
    blockerInstance.enableBlockingInSession(tabSess)
    console.log('[AdBlocker] Ads & tracking filters enabled for active tab session.')
  } catch (err) {
    console.error('[AdBlocker] Error enabling blocking in tab session:', err)
  }
}

export function disableBlocking(): void {
  if (!blockerInstance) return
  const tabSess = session.fromPartition('persist:default')

  try {
    blockerInstance.disableBlockingInSession(tabSess)
    console.log('[AdBlocker] Ads & tracking filters disabled for active tab session.')
  } catch (err) {
    console.error('[AdBlocker] Error disabling blocking in tab session:', err)
  }
}
