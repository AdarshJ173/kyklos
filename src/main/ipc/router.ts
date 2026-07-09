import { ipcMain } from 'electron'
import type Database from 'better-sqlite3'
import type { BaseWindow, WebContentsView } from 'electron'
import { IPC } from '../../shared/ipc-contract'
import { DEFAULT_SETTINGS } from '../../shared/constants'
import type { TabManager } from '../tabs/TabManager'
import { semanticSearch, fuzzySearch } from '../services/SearchService'
import { addBookmark, listBookmarks, removeBookmark } from '../services/BookmarkService'
import { searchHistory, clearHistory, addHistoryEntry } from '../services/HistoryService'
import { openRouter } from '../services/OpenRouterClient'

export function registerIpc(
  _win: BaseWindow,
  tabManager: TabManager,
  overlayView: WebContentsView,
  db: Database.Database
): void {
  // ── Tabs ─────────────────────────────────────────────────────────────────
  ipcMain.handle(IPC.TABS_CREATE, (_e, url?: string) => {
    const tab = tabManager.create(url)
    return tab.id
  })

  ipcMain.handle(IPC.TABS_CLOSE, (_e, id: string) => {
    tabManager.close(id)
  })

  ipcMain.handle(IPC.TABS_ACTIVATE, (_e, id: string) => {
    tabManager.activate(id)
  })

  ipcMain.handle(IPC.TABS_ACTION, (_e, id: string, action: string) => {
    tabManager.doAction(id, action as 'close' | 'pin' | 'mute' | 'duplicate')
  })

  ipcMain.handle(IPC.TABS_NAVIGATE, (_e, id: string, url: string) => {
    tabManager.navigate(id, url)
    // Record history after navigate
    const tab = tabManager.getActive()
    if (tab) {
      tab.once('update', () => {
        if (tab.url && !tab.url.startsWith('aura:')) {
          addHistoryEntry(db, { url: tab.url, title: tab.title, faviconUrl: tab.faviconUrl })
        }
      })
    }
  })

  ipcMain.handle(IPC.TABS_GO_BACK, (_e, id: string) => {
    tabManager.tabs.get(id)?.goBack()
  })

  ipcMain.handle(IPC.TABS_GO_FORWARD, (_e, id: string) => {
    const tab = tabManager.tabs.get(id)
    tab?.goForward()
  })

  ipcMain.handle(IPC.TABS_RELOAD, (_e, id: string) => {
    tabManager.tabs.get(id)?.reload()
  })

  ipcMain.handle(IPC.TABS_STOP, (_e, id: string) => {
    tabManager.tabs.get(id)?.stop()
  })

  ipcMain.handle(IPC.TABS_SNAPSHOT, () => {
    return tabManager.snapshot()
  })

  // ── Chrome visibility ────────────────────────────────────────────────────
  ipcMain.on(IPC.CHROME_REVEAL, () => {
    tabManager.setChromeRevealed(true)
  })

  ipcMain.on(IPC.CHROME_HIDE, () => {
    tabManager.setChromeRevealed(false)
  })

  // Overlay pointer-events toggling is done renderer-side via CSS.
  // Main process handles this by messaging the overlay renderer.
  ipcMain.on('overlay:captureMode', (_e, capture: boolean) => {
    overlayView.webContents.send('overlay:pointerEvents', capture)
  })

  // ── Search ───────────────────────────────────────────────────────────────
  ipcMain.handle(IPC.SEARCH_SEMANTIC, async (_e, query: string) => {
    return semanticSearch(db, query)
  })

  ipcMain.handle(IPC.SEARCH_FUZZY, (_e, query: string) => {
    return fuzzySearch(db, query)
  })

  // ── Bookmarks ─────────────────────────────────────────────────────────────
  ipcMain.handle(IPC.BOOKMARKS_ADD, async (_e, data) => {
    return addBookmark(db, data)
  })

  ipcMain.handle(IPC.BOOKMARKS_REMOVE, (_e, id: string) => {
    removeBookmark(db, id)
  })

  ipcMain.handle(IPC.BOOKMARKS_LIST, () => {
    return listBookmarks(db)
  })

  // ── History ───────────────────────────────────────────────────────────────
  ipcMain.handle(IPC.HISTORY_SEARCH, (_e, query: string) => {
    return searchHistory(db, query)
  })

  ipcMain.handle(IPC.HISTORY_CLEAR, () => {
    clearHistory(db)
  })

  // ── Settings ──────────────────────────────────────────────────────────────
  ipcMain.handle(IPC.SETTINGS_GET, () => {
    const rows = db.prepare('SELECT key, value FROM settings').all() as {
      key: string
      value: string
    }[]
    const settings: Record<string, unknown> = { ...DEFAULT_SETTINGS }
    for (const row of rows) {
      try {
        settings[row.key] = JSON.parse(row.value)
      } catch {
        settings[row.key] = row.value
      }
    }
    // Include API key presence (never send the actual key)
    settings.hasOpenRouterKey = openRouter.hasKey()
    return settings
  })

  ipcMain.handle(IPC.SETTINGS_SET, (_e, key: string, value: unknown) => {
    if (key === 'openRouterKey') {
      openRouter.setKey(value as string)
      return
    }
    db.prepare('INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)').run(
      key,
      JSON.stringify(value)
    )
  })
}
