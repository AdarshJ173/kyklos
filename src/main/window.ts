import { BaseWindow, WebContentsView, screen } from 'electron'
import { join } from 'node:path'
import { platform } from 'node:process'
import { is } from '@electron-toolkit/utils'
import { KYKLOS_URLS } from '../shared/constants'
import { TabManager } from './tabs/TabManager'
import { registerShortcuts } from './shortcuts'

export function createMainWindow(): {
  win: BaseWindow
  tabManager: TabManager
  overlayView: WebContentsView
  wallpaperView: WebContentsView
} {
  const { workArea } = screen.getPrimaryDisplay()

  const win = new BaseWindow({
    title: 'kyklos',
    icon: join(__dirname, '../../resources/icon.png'),
    width: Math.min(1440, workArea.width - 80),
    height: Math.min(900, workArea.height - 80),
    minWidth: 800,
    minHeight: 500,
    show: false,
    frame: false,
    titleBarStyle: platform === 'darwin' ? 'hiddenInset' : 'hidden',
    trafficLightPosition: platform === 'darwin' ? { x: 14, y: 16 } : undefined,
    titleBarOverlay:
      platform === 'win32'
        ? { color: '#00000000', symbolColor: '#E7EAF2', height: 48 }
        : undefined,
    backgroundColor: '#00000000',
    vibrancy: platform === 'darwin' ? 'under-window' : undefined,
    visualEffectState: platform === 'darwin' ? 'active' : undefined,
    roundedCorners: true
  })

  // Windows 11 Mica — graceful degradation on Win 10 / when package unavailable
  if (platform === 'win32') {
    void import('mica-electron')
      .then(({ setMica }) => setMica(win, 'dark'))
      .catch(() => {
        /* Win 10 or mica-electron not installed */
      })
  }

  const preloadPath = join(__dirname, '../preload/index.js')

  // ── z=0: Wallpaper view ───────────────────────────────────
  const wallpaperView = new WebContentsView({
    webPreferences: { contextIsolation: true, sandbox: true, nodeIntegration: false }
  })
  wallpaperView.setBackgroundColor('#0B0D12')
  if (is.dev) {
    wallpaperView.webContents
      .loadURL(`${process.env['ELECTRON_RENDERER_URL']}/wallpaper.html`)
      .catch(() => wallpaperView.webContents.loadURL(KYKLOS_URLS.WALLPAPER))
  } else {
    wallpaperView.webContents.loadURL(KYKLOS_URLS.WALLPAPER)
  }
  win.contentView.addChildView(wallpaperView)

  // ── z=1..N: Tab views (managed by TabManager) ─────────────
  const tabManager = new TabManager(win)

  // ── z=N+1: Chrome bar (top URL bar) ──────────────────────
  const chromeView = new WebContentsView({
    webPreferences: {
      preload: preloadPath,
      contextIsolation: true,
      sandbox: true,
      nodeIntegration: false
    }
  })
  chromeView.setBackgroundColor('#00000000')
  if (is.dev && process.env['ELECTRON_RENDERER_URL']) {
    chromeView.webContents.loadURL(`${process.env['ELECTRON_RENDERER_URL']}/chrome.html`)
  } else {
    chromeView.webContents.loadURL(KYKLOS_URLS.CHROME)
  }
  win.contentView.addChildView(chromeView)

  // ── z=top: Overlay (wheel + command bar + hover hint) ─────
  const overlayView = new WebContentsView({
    webPreferences: {
      preload: preloadPath,
      contextIsolation: true,
      sandbox: true,
      nodeIntegration: false
    }
  })
  overlayView.setBackgroundColor('#00000000')
  if (is.dev && process.env['ELECTRON_RENDERER_URL']) {
    overlayView.webContents.loadURL(`${process.env['ELECTRON_RENDERER_URL']}/overlay.html`)
  } else {
    overlayView.webContents.loadURL(KYKLOS_URLS.OVERLAY)
  }
  // Overlay is fully transparent — pointer events handled by CSS pointer-events:none
  // in the renderer. No setIgnoreMouseEvents needed here.
  win.contentView.addChildView(overlayView)

  // Wire up tabManager references
  tabManager.init(chromeView, overlayView)

  // Keyboard shortcuts (wheel, Cmd+K, Cmd+L)
  registerShortcuts(win, chromeView, overlayView, tabManager)

  // Relayout helper to set correct bounds when window sizes are loaded/changed
  const relayout = () => {
    const [nw, nh] = win.getContentSize()
    if (nw === 0 || nh === 0) return
    wallpaperView.setBounds({ x: 0, y: 0, width: nw, height: nh })
    tabManager.relayout()
  }

  // Handle window resize — all views must be re-laid out manually
  win.on('resize', relayout)

  console.log('[Main Window] Registering show event listener and calling win.show()')
  win.on('show', () => {
    // ── Initial Tab ───────────────────────────────────────────
    if (is.dev) {
      // Dev sandbox start page
      tabManager.create(KYKLOS_URLS.NEWTAB)
    } else {
      // Prod default new tab
      // @ts-ignore: db placeholder
      const rows = db.prepare("SELECT value FROM settings WHERE key = 'newTabUrl'").all() as {
        value: string
      }[]
      const userUrl = rows[0]?.value || KYKLOS_URLS.NEWTAB
      tabManager.create(userUrl)
    }
  })

  win.show()

  // Fallback check to ensure at least one tab is open
  setTimeout(() => {
    if (tabManager.tabs.size === 0) {
      tabManager.create(KYKLOS_URLS.NEWTAB)
    }
  }, 1000)

  win.on('closed', () => {
    console.log('[Main Window] Window closed')
    tabManager.destroyAll()
  })

  return { win, tabManager, overlayView, wallpaperView }
}
