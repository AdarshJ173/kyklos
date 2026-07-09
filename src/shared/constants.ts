// ============================================================
// AURA shared constants
// ============================================================

export const KYKLOS_SCHEME = 'kyklos'

export const KYKLOS_URLS = {
  NEWTAB: 'kyklos://newtab/',
  CHROME: 'kyklos://chrome/',
  OVERLAY: 'kyklos://overlay/',
  SETTINGS: 'kyklos://settings/',
  WALLPAPER: 'kyklos://wallpaper/'
} as const

export const CHROME_BAR_HEIGHT = 48  // just the URL bar row
export const CHROME_HEIGHT = 84     // URL bar (48) + tab strip (36)
export const HOVER_ZONE_PX = 6
export const WHEEL_R_INNER_0 = 60
export const WHEEL_R_INNER_1 = 130
export const WHEEL_R_OUTER_0 = 140
export const WHEEL_R_OUTER_1 = 200
export const WHEEL_DEAD_ZONE = 40
export const MAX_WHEEL_TABS = 12

export const DEFAULT_SETTINGS = {
  openRouterKey: '',
  embeddingModel: 'openai/text-embedding-3-small',
  chatModel: 'deepseek/deepseek-chat',
  theme: 'dark' as const,
  wallpaper: 'mesh-1',
  wheelKey: 'Alt',
  newTabUrl: 'kyklos://newtab/',
  adBlockEnabled: true,
  showHoverHint: true
}
