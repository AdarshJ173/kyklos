import { contextBridge, ipcRenderer } from 'electron'
import { IPC } from '../shared/ipc-contract'
import type {
  TabsState,
  ChromeState,
  SearchResult,
  Bookmark,
  HistoryEntry,
  Settings,
  WheelPosition
} from '../shared/models'

// ──────────────────────────────────────────────────────────────
// The narrow, typed API surface exposed to ALL aura:// pages
// (chrome, overlay, newtab, settings)
// ──────────────────────────────────────────────────────────────

const aura = {
  tabs: {
    create: (url?: string): Promise<string> => ipcRenderer.invoke(IPC.TABS_CREATE, url),
    close: (id: string): Promise<void> => ipcRenderer.invoke(IPC.TABS_CLOSE, id),
    activate: (id: string): Promise<void> => ipcRenderer.invoke(IPC.TABS_ACTIVATE, id),
    action: (id: string, action: string): Promise<void> =>
      ipcRenderer.invoke(IPC.TABS_ACTION, id, action),
    navigate: (id: string, url: string): Promise<void> =>
      ipcRenderer.invoke(IPC.TABS_NAVIGATE, id, url),
    goBack: (id: string): Promise<void> => ipcRenderer.invoke(IPC.TABS_GO_BACK, id),
    goForward: (id: string): Promise<void> => ipcRenderer.invoke(IPC.TABS_GO_FORWARD, id),
    reload: (id: string): Promise<void> => ipcRenderer.invoke(IPC.TABS_RELOAD, id),
    stop: (id: string): Promise<void> => ipcRenderer.invoke(IPC.TABS_STOP, id),
    snapshot: (): Promise<TabsState> => ipcRenderer.invoke(IPC.TABS_SNAPSHOT),

    // Push subscriptions
    onState: (cb: (state: TabsState) => void) => {
      const handler = (_: unknown, state: TabsState) => cb(state)
      ipcRenderer.on(IPC.TABS_STATE, handler)
      return () => ipcRenderer.removeListener(IPC.TABS_STATE, handler)
    }
  },

  chrome: {
    reveal: () => ipcRenderer.send(IPC.CHROME_REVEAL),
    hide: () => ipcRenderer.send(IPC.CHROME_HIDE),
    onState: (cb: (state: ChromeState) => void) => {
      const handler = (_: unknown, s: ChromeState) => cb(s)
      ipcRenderer.on(IPC.CHROME_STATE, handler)
      return () => ipcRenderer.removeListener(IPC.CHROME_STATE, handler)
    },
    onFocusUrl: (cb: () => void) => {
      ipcRenderer.on(IPC.CHROME_FOCUS_URL, cb)
      return () => ipcRenderer.removeListener(IPC.CHROME_FOCUS_URL, cb)
    }
  },

  overlay: {
    setCaptureMode: (capture: boolean) => ipcRenderer.invoke('overlay:captureMode', capture),
    onWheelOpen: (cb: (pos: WheelPosition) => void) => {
      const handler = (_: unknown, pos: WheelPosition) => cb(pos)
      ipcRenderer.on(IPC.WHEEL_OPEN, handler)
      return () => ipcRenderer.removeListener(IPC.WHEEL_OPEN, handler)
    },
    onWheelClose: (cb: () => void) => {
      ipcRenderer.on(IPC.WHEEL_CLOSE, cb)
      return () => ipcRenderer.removeListener(IPC.WHEEL_CLOSE, cb)
    },
    onCommandBarOpen: (cb: () => void) => {
      ipcRenderer.on('commandbar:open', cb)
      return () => ipcRenderer.removeListener('commandbar:open', cb)
    },
    onCommandBarClose: (cb: () => void) => {
      ipcRenderer.on('commandbar:close', cb)
      return () => ipcRenderer.removeListener('commandbar:close', cb)
    },
    onPointerEvents: (cb: (capture: boolean) => void) => {
      const handler = (_: unknown, active: boolean) => cb(active)
      ipcRenderer.on('overlay:pointerEvents', handler)
      return () => ipcRenderer.removeListener('overlay:pointerEvents', handler)
    }
  },

  search: {
    semantic: (query: string): Promise<SearchResult[]> =>
      ipcRenderer.invoke(IPC.SEARCH_SEMANTIC, query),
    fuzzy: (query: string): Promise<SearchResult[]> => ipcRenderer.invoke(IPC.SEARCH_FUZZY, query)
  },

  bookmarks: {
    add: (data: {
      url: string
      title: string
      description?: string
      tags?: string[]
      faviconUrl?: string
    }): Promise<Bookmark> => ipcRenderer.invoke(IPC.BOOKMARKS_ADD, data),
    remove: (id: string): Promise<void> => ipcRenderer.invoke(IPC.BOOKMARKS_REMOVE, id),
    list: (): Promise<Bookmark[]> => ipcRenderer.invoke(IPC.BOOKMARKS_LIST),
    isBookmarked: (url: string): Promise<boolean> =>
      ipcRenderer.invoke(IPC.BOOKMARKS_IS_BOOKMARKED, url)
  },

  history: {
    search: (query: string): Promise<HistoryEntry[]> =>
      ipcRenderer.invoke(IPC.HISTORY_SEARCH, query),
    clear: (): Promise<void> => ipcRenderer.invoke(IPC.HISTORY_CLEAR)
  },

  settings: {
    get: (): Promise<Settings & { hasOpenRouterKey: boolean }> =>
      ipcRenderer.invoke(IPC.SETTINGS_GET),
    set: (key: string, value: unknown): Promise<void> =>
      ipcRenderer.invoke(IPC.SETTINGS_SET, key, value),
    onWallpaperChanged: (cb: (wallpaper: string) => void) => {
      const handler = (_: unknown, w: string) => cb(w)
      ipcRenderer.on(IPC.SETTINGS_WALLPAPER_CHANGED, handler)
      return () => ipcRenderer.removeListener(IPC.SETTINGS_WALLPAPER_CHANGED, handler)
    },
    clearData: (options: { history: boolean; cache: boolean; cookies: boolean }): Promise<void> =>
      ipcRenderer.invoke(IPC.SETTINGS_CLEAR_DATA, options),
    selectDownloadDir: (): Promise<string> =>
      ipcRenderer.invoke(IPC.SETTINGS_SELECT_DOWNLOAD_DIR),
    onSettingsUpdated: (cb: (data: { key: string; value: any }) => void) => {
      const handler = (_: unknown, data: { key: string; value: any }) => cb(data)
      ipcRenderer.on('settings:updated', handler)
      return () => ipcRenderer.removeListener('settings:updated', handler)
    }
  },

  passwords: {
    list: (): Promise<any[]> => ipcRenderer.invoke(IPC.PASSWORDS_LIST),
    add: (data: any): Promise<void> => ipcRenderer.invoke(IPC.PASSWORDS_ADD, data),
    remove: (id: string): Promise<void> => ipcRenderer.invoke(IPC.PASSWORDS_REMOVE, id)
  },

  extensions: {
    list: (): Promise<any[]> => ipcRenderer.invoke(IPC.EXTENSIONS_LIST),
    loadLocal: (path: string): Promise<any> => ipcRenderer.invoke(IPC.EXTENSIONS_LOAD_LOCAL, path),
    unload: (id: string): Promise<void> => ipcRenderer.invoke(IPC.EXTENSIONS_UNLOAD, id),
    toggle: (id: string, enabled: boolean): Promise<void> => ipcRenderer.invoke(IPC.EXTENSIONS_TOGGLE, id, enabled)
  }
}

declare global {
  interface Window {
    aura: typeof aura
  }
}

// Expose on kyklos:// pages (production) and localhost (Vite dev server)
const isKyklosPage =
  typeof location !== 'undefined' &&
  (location.protocol === 'kyklos:' || location.hostname === 'localhost')

if (isKyklosPage) {
  if (process.contextIsolated) {
    try {
      contextBridge.exposeInMainWorld('kyklos', aura)
      contextBridge.exposeInMainWorld('aura', aura)
    } catch (e) {
      console.error('[preload] contextBridge error:', e)
    }
  } else {
    const win = window as any
    win.kyklos = aura
    win.aura = aura
  }
}

// TypeScript augmentation for renderer-side type safety
export type KyklosAPI = typeof aura
