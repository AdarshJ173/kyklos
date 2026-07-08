// ============================================================
// AURA shared data models
// ============================================================

export interface TabModel {
  id: string
  url: string
  title: string
  faviconUrl: string
  pinned: boolean
  muted: boolean
  loading: boolean
  canGoBack: boolean
  canGoForward: boolean
  partition: string
  createdAt: number
}

export interface TabsState {
  tabs: TabModel[]
  activeId: string | null
}

export interface ChromeState {
  url: string
  loading: boolean
  canGoBack: boolean
  canGoForward: boolean
  title: string
}

export interface Bookmark {
  id: string
  url: string
  title: string
  description: string
  tags: string[]
  faviconUrl: string
  createdAt: number
  updatedAt: number
}

export interface HistoryEntry {
  id: string
  url: string
  title: string
  faviconUrl: string
  visitedAt: number
  visitCount: number
}

export interface SearchResult {
  id: string
  type: 'bookmark' | 'history' | 'tab'
  url: string
  title: string
  description: string
  faviconUrl: string
  score: number
}

export interface DownloadItem {
  id: string
  url: string
  filename: string
  savePath: string
  state: 'progressing' | 'completed' | 'cancelled' | 'interrupted'
  receivedBytes: number
  totalBytes: number
  startedAt: number
}

export interface Settings {
  openRouterKey: string
  embeddingModel: string
  chatModel: string
  theme: 'dark' | 'light' | 'system'
  wallpaper: string
  wheelKey: string
  newTabUrl: string
  adBlockEnabled: boolean
  showHoverHint: boolean
}

export interface WheelPosition {
  x: number
  y: number
}
