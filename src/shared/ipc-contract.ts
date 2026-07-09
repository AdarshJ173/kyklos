// ============================================================
// AURA IPC Contract — typed channel names
// ============================================================

export const IPC = {
  // Tab management
  TABS_CREATE: 'tabs:create',
  TABS_CLOSE: 'tabs:close',
  TABS_ACTIVATE: 'tabs:activate',
  TABS_ACTION: 'tabs:action',
  TABS_NAVIGATE: 'tabs:navigate',
  TABS_GO_BACK: 'tabs:goBack',
  TABS_GO_FORWARD: 'tabs:goForward',
  TABS_RELOAD: 'tabs:reload',
  TABS_STOP: 'tabs:stop',
  TABS_SNAPSHOT: 'tabs:snapshot',
  // Push from main → renderer
  TABS_STATE: 'tabs:state',

  // Chrome bar visibility
  CHROME_REVEAL: 'chrome:reveal',
  CHROME_HIDE: 'chrome:hide',
  CHROME_FOCUS_URL: 'chrome:focusUrl',
  CHROME_STATE: 'chrome:state', // push: { url, loading, canBack, canFwd }

  // Radial wheel
  WHEEL_OPEN: 'wheel:open', // push: { x, y }
  WHEEL_CLOSE: 'wheel:close', // push

  // Search
  SEARCH_SEMANTIC: 'search:semantic',
  SEARCH_FUZZY: 'search:fuzzy',

  // Bookmarks
  BOOKMARKS_ADD: 'bookmarks:add',
  BOOKMARKS_REMOVE: 'bookmarks:remove',
  BOOKMARKS_LIST: 'bookmarks:list',

  BOOKMARKS_IS_BOOKMARKED: 'bookmarks:isBookmarked',

  // History
  HISTORY_SEARCH: 'history:search',
  HISTORY_CLEAR: 'history:clear',

  // Settings
  SETTINGS_GET: 'settings:get',
  SETTINGS_SET: 'settings:set',
  SETTINGS_WALLPAPER_CHANGED: 'settings:wallpaperChanged', // push: wallpaper string
  SETTINGS_CLEAR_DATA: 'settings:clearData',
  SETTINGS_SELECT_DOWNLOAD_DIR: 'settings:selectDownloadDir',

  // Passwords
  PASSWORDS_LIST: 'passwords:list',
  PASSWORDS_ADD: 'passwords:add',
  PASSWORDS_REMOVE: 'passwords:remove',

  // Extensions
  EXTENSIONS_LIST: 'extensions:list',
  EXTENSIONS_LOAD_LOCAL: 'extensions:loadLocal',
  EXTENSIONS_UNLOAD: 'extensions:unload',
  EXTENSIONS_TOGGLE: 'extensions:toggle',

  // Downloads
  DOWNLOADS_LIST: 'downloads:list'
} as const

export type IpcChannel = (typeof IPC)[keyof typeof IPC]
