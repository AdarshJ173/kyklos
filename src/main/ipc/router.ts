import { ipcMain, session } from 'electron'
import type Database from 'better-sqlite3'
import type { BaseWindow, WebContentsView } from 'electron'
import { IPC } from '../../shared/ipc-contract'
import { DEFAULT_SETTINGS } from '../../shared/constants'
import type { TabManager } from '../tabs/TabManager'
import { semanticSearch, fuzzySearch } from '../services/SearchService'
import { addBookmark, listBookmarks, removeBookmark, isBookmarked } from '../services/BookmarkService'
import { searchHistory, clearHistory } from '../services/HistoryService'
import { openRouter } from '../services/OpenRouterClient'

export function registerIpc(
  win: BaseWindow,
  tabManager: TabManager,
  overlayView: WebContentsView,
  wallpaperView: WebContentsView,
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

  // Overlay pointer-events toggling
  ipcMain.handle('overlay:captureMode', (_e, capture: boolean) => {
    tabManager.setOverlayCaptured(capture)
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

  ipcMain.handle(IPC.BOOKMARKS_IS_BOOKMARKED, (_e, url: string) => {
    return isBookmarked(db, url)
  })

  // ── History ───────────────────────────────────────────────────────────────
  ipcMain.handle(IPC.HISTORY_SEARCH, (_e, query: string) => {
    return searchHistory(db, query)
  })

  ipcMain.handle(IPC.HISTORY_CLEAR, () => {
    clearHistory(db)
  })

  // ── Downloads ─────────────────────────────────────────────────────────────
  ipcMain.handle(IPC.DOWNLOADS_LIST, () => {
    const rows = db
      .prepare('SELECT * FROM downloads ORDER BY started_at DESC LIMIT 50')
      .all()
    return rows
  })

  // Track new downloads via session
  session.defaultSession.on('will-download', (_e, item) => {
    const id = crypto.randomUUID()
    const now = Date.now()
    db.prepare(
      `INSERT INTO downloads (id, url, filename, save_path, state, received_bytes, total_bytes, started_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(id, item.getURL(), item.getFilename(), '', 'progressing', 0, item.getTotalBytes(), now)

    item.on('updated', (_e, state) => {
      db.prepare(
        `UPDATE downloads SET state = ?, received_bytes = ?, total_bytes = ? WHERE id = ?`
      ).run(state, item.getReceivedBytes(), item.getTotalBytes(), id)
    })

    item.once('done', (_e, state) => {
      db.prepare(
        `UPDATE downloads SET state = ?, received_bytes = ?, total_bytes = ?, save_path = ? WHERE id = ?`
      ).run(state, item.getReceivedBytes(), item.getTotalBytes(), item.getSavePath(), id)
    })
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
    // Push wallpaper changes to wallpaper view for live update
    if (key === 'wallpaper') {
      wallpaperView.webContents.send(IPC.SETTINGS_WALLPAPER_CHANGED, value)
    }
    // Toggle adblocker
    if (key === 'adBlockEnabled') {
      const { enableBlocking, disableBlocking } = require('../services/AdBlockerService')
      if (value === true) enableBlocking()
      else disableBlocking()
    }

    // Broadcast to all renderers
    const { webContents } = require('electron')
    for (const wc of webContents.getAllWebContents()) {
      try {
        wc.send('settings:updated', { key, value })
      } catch {}
    }
  })

  ipcMain.handle(IPC.SETTINGS_CLEAR_DATA, async (_e, options: { history: boolean; cache: boolean; cookies: boolean }) => {
    if (options.history) {
      clearHistory(db)
    }
    if (options.cache) {
      await session.defaultSession.clearCache()
    }
    if (options.cookies) {
      await session.defaultSession.clearStorageData({ storages: ['cookies'] })
    }
  })

  ipcMain.handle(IPC.SETTINGS_SELECT_DOWNLOAD_DIR, async () => {
    const { dialog } = require('electron')
    const result = await dialog.showOpenDialog(win, {
      properties: ['openDirectory'],
      title: 'Select Downloads Folder'
    })
    return result.filePaths[0] ?? ''
  })

  // ── Passwords ─────────────────────────────────────────────────────────────
  ipcMain.handle(IPC.PASSWORDS_LIST, () => {
    const rows = db.prepare('SELECT * FROM passwords ORDER BY created_at DESC').all() as any[]
    return rows.map((r) => ({
      id: r.id,
      url: r.url,
      username: r.username,
      password: r.password,
      createdAt: r.created_at
    }))
  })

  ipcMain.handle(IPC.PASSWORDS_ADD, (_e, data: { url: string; username: string; password: string }) => {
    const id = crypto.randomUUID()
    const now = Date.now()
    db.prepare(
      'INSERT INTO passwords (id, url, username, password, created_at) VALUES (?, ?, ?, ?, ?)'
    ).run(id, data.url, data.username, data.password, now)
  })

  ipcMain.handle(IPC.PASSWORDS_REMOVE, (_e, id: string) => {
    db.prepare('DELETE FROM passwords WHERE id = ?').run(id)
  })

  // ── Extensions ────────────────────────────────────────────────────────────
  ipcMain.handle(IPC.EXTENSIONS_LIST, () => {
    const { listExtensions } = require('../services/ExtensionService')
    return listExtensions()
  })

  ipcMain.handle(IPC.EXTENSIONS_LOAD_LOCAL, async () => {
    const { dialog } = require('electron')
    const { loadLocalExtension } = require('../services/ExtensionService')

    const result = await dialog.showOpenDialog(win, {
      properties: ['openDirectory'],
      title: 'Select Unpacked Extension Folder (containing manifest.json)'
    })

    if (result.filePaths && result.filePaths[0]) {
      return loadLocalExtension(result.filePaths[0])
    }
    return null
  })

  ipcMain.handle(IPC.EXTENSIONS_UNLOAD, (_e, id: string) => {
    const { unloadExtension } = require('../services/ExtensionService')
    unloadExtension(id)
  })

  ipcMain.handle(IPC.EXTENSIONS_TOGGLE, async (_e, id: string, enabled: boolean) => {
    const { toggleExtension } = require('../services/ExtensionService')
    await toggleExtension(id, enabled)
  })
}
