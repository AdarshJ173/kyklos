import { BaseWindow, WebContentsView } from 'electron'
import { Tab } from './Tab'
import { CHROME_HEIGHT, KYKLOS_URLS } from '../../shared/constants'
import type { TabsState, TabModel } from '../../shared/models'
import { IPC } from '../../shared/ipc-contract'

type TabAction = 'close' | 'pin' | 'mute' | 'duplicate'

export class TabManager {
  readonly tabs = new Map<string, Tab>()
  private activeId: string | null = null
  private chromeView: WebContentsView | null = null
  private overlayView: WebContentsView | null = null
  private chromeRevealed = true
  private overlayCaptured = false
  private readonly closedTabsHistory: string[] = []

  constructor(private readonly win: BaseWindow) {}

  /** Called after chrome + overlay views are created */
  init(chromeView: WebContentsView, overlayView: WebContentsView): void {
    this.chromeView = chromeView
    this.overlayView = overlayView
  }

  // ── Tab lifecycle ──────────────────────────────────────────

  create(url: string = KYKLOS_URLS.NEWTAB): Tab {
    const tab = new Tab()
    tab.on('update', () => {
      this.broadcastState()
      // If this is the active tab, also refresh the chrome bar URL/title/loading
      if (this.activeId === tab.id) this.broadcastChromeState()
    })
    this.tabs.set(tab.id, tab)

    // Insert tab view below chrome + overlay (just above wallpaper at index 1)
    // chrome is N-2, overlay is N-1 from contentView children
    const totalChildren = this.win.contentView.children.length
    const insertIdx = Math.max(1, totalChildren - 2) // before chrome and overlay
    this.win.contentView.addChildView(tab.view, insertIdx)

    this.activate(tab.id)
    tab.loadURL(url)
    return tab
  }

  activate(id: string): void {
    if (!this.tabs.has(id)) return
    this.activeId = id
    this.relayout()
    this.broadcastState()
    this.broadcastChromeState()
  }

  activateByIndex(n: number): void {
    const ids = [...this.tabs.keys()]
    const id = ids[n]
    if (id) this.activate(id)
  }

  close(id: string): void {
    const tab = this.tabs.get(id)
    if (!tab) return

    // Save to closed history if it's a real page
    if (tab.url && tab.url !== KYKLOS_URLS.NEWTAB) {
      this.closedTabsHistory.push(tab.url)
    }

    this.win.contentView.removeChildView(tab.view)
    tab.destroy()
    this.tabs.delete(id)

    if (this.activeId === id) {
      const ids = [...this.tabs.keys()]
      this.activeId = ids[ids.length - 1] ?? null
      if (!this.activeId) {
        // Always keep at least one tab
        this.create()
        return
      }
    }
    this.relayout()
    this.broadcastState()
  }

  reopenLastClosedTab(): void {
    const url = this.closedTabsHistory.pop()
    if (url) {
      this.create(url)
    }
  }

  activateNextTab(): void {
    const ids = [...this.tabs.keys()]
    if (ids.length <= 1) return
    const idx = this.activeId ? ids.indexOf(this.activeId) : -1
    const nextIdx = (idx + 1) % ids.length
    this.activate(ids[nextIdx])
  }

  activatePrevTab(): void {
    const ids = [...this.tabs.keys()]
    if (ids.length <= 1) return
    const idx = this.activeId ? ids.indexOf(this.activeId) : -1
    const prevIdx = (idx - 1 + ids.length) % ids.length
    this.activate(ids[prevIdx])
  }

  doAction(id: string, action: TabAction): void {
    const tab = this.tabs.get(id)
    if (!tab) return
    switch (action) {
      case 'close':
        this.close(id)
        break
      case 'pin':
        tab.setPinned(!tab.pinned)
        break
      case 'mute':
        tab.setMuted(!tab.muted)
        break
      case 'duplicate': {
        const dup = this.create(tab.url)
        this.activate(dup.id)
        break
      }
    }
  }

  navigate(id: string, url: string): void {
    const tab = this.tabs.get(id)
    if (!tab) return
    // Normalize URL
    let normalized = url.trim()
    if (
      !normalized.startsWith('http') &&
      !normalized.startsWith('kyklos:') &&
      !normalized.startsWith('file:')
    ) {
      if (normalized.includes('.') && !normalized.includes(' ')) {
        normalized = `https://${normalized}`
      } else {
        // Query search engine from settings
        let engineBase = 'https://www.google.com/search?q='
        try {
          const row = require('../services/db').getDb().prepare("SELECT value FROM settings WHERE key = 'searchEngine'").get() as { value: string } | undefined
          if (row) {
            const engine = JSON.parse(row.value)
            if (engine === 'bing') engineBase = 'https://www.bing.com/search?q='
            if (engine === 'duckduckgo') engineBase = 'https://duckduckgo.com/?q='
            if (engine === 'yahoo') engineBase = 'https://search.yahoo.com/search?p='
          }
        } catch {}
        normalized = `${engineBase}${encodeURIComponent(normalized)}`
      }
    }
    tab.loadURL(normalized)
    this.broadcastChromeState()
  }

  getActive(): Tab | undefined {
    return this.activeId ? this.tabs.get(this.activeId) : undefined
  }

  snapshot(): TabsState {
    const tabsList: TabModel[] = []
    // Pinned first, then sorted by creation time
    for (const tab of this.tabs.values()) {
      if (tab.pinned) tabsList.unshift(tab.toModel())
      else tabsList.push(tab.toModel())
    }
    return { tabs: tabsList, activeId: this.activeId }
  }

  // ── Chrome bar reveal ──────────────────────────────────────

  setChromeRevealed(_revealed: boolean): void {
    // Chrome bar is permanently visible
  }

  setOverlayCaptured(captured: boolean): void {
    if (this.overlayCaptured === captured) return
    this.overlayCaptured = captured
    this.relayout()
  }

  // ── Layout ─────────────────────────────────────────────────

  relayout(): void {
    const [w, h] = this.win.getContentSize()
    const chromeH = this.chromeRevealed ? CHROME_HEIGHT : 0
    const tabY = chromeH
    const tabH = h - chromeH

    for (const [id, tab] of this.tabs) {
      if (id === this.activeId) {
        tab.view.setBounds({ x: 0, y: tabY, width: w, height: tabH })
        tab.view.setVisible(true)
      } else {
        tab.view.setBounds({ x: 0, y: 0, width: 0, height: 0 })
        tab.view.setVisible(false)
      }
    }

    // Slide chrome view — show full height (url bar + tab strip)
    if (this.chromeView) {
      const chromeY = this.chromeRevealed ? 0 : -CHROME_HEIGHT
      this.chromeView.setBounds({ x: 0, y: chromeY, width: w, height: CHROME_HEIGHT })
    }

    // Dynamic overlayView bounds and visibility
    if (this.overlayView) {
      if (this.overlayCaptured) {
        this.overlayView.setBounds({ x: 0, y: 0, width: w, height: h })
        this.overlayView.setVisible(true)
      } else if (this.chromeRevealed) {
        this.overlayView.setBounds({ x: 0, y: 0, width: 0, height: 0 })
        this.overlayView.setVisible(false)
      } else {
        this.overlayView.setBounds({ x: 0, y: 0, width: w, height: 6 })
        this.overlayView.setVisible(true)
      }
    }
  }

  // ── Broadcast ──────────────────────────────────────────────

  broadcastState(): void {
    const state = this.snapshot()
    this.chromeView?.webContents.send(IPC.TABS_STATE, state)
    this.overlayView?.webContents.send(IPC.TABS_STATE, state)
  }

  broadcastChromeState(): void {
    const tab = this.getActive()
    if (!tab) return
    const state = {
      url: tab.url,
      title: tab.title,
      loading: tab.loading,
      canGoBack: tab.canGoBack,
      canGoForward: tab.canGoForward
    }
    this.chromeView?.webContents.send(IPC.CHROME_STATE, state)
  }

  destroyAll(): void {
    for (const tab of this.tabs.values()) tab.destroy()
    this.tabs.clear()
  }
}
