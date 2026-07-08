import { BaseWindow, WebContentsView, screen } from 'electron'
import { join } from 'node:path'
import { platform } from 'node:process'
import { is } from '@electron-toolkit/utils'
import { AURA_URLS, CHROME_HEIGHT } from '../shared/constants'
import { TabManager } from './tabs/TabManager'
import { registerShortcuts } from './shortcuts'

export function createMainWindow(): {
  win: BaseWindow
  tabManager: TabManager
  overlayView: WebContentsView
} {
  const { workArea } = screen.getPrimaryDisplay()

  const win = new BaseWindow({
    width: Math.min(1440, workArea.width - 80),
    height: Math.min(900, workArea.height - 80),
    minWidth: 800,
    minHeight: 500,
    show: false,
    frame: false,
    titleBarStyle: platform === 'darwin' ? 'hiddenInset' : 'hidden',
    trafficLightPosition: platform === 'darwin' ? { x: 14, y: 16 } : undefined,
    titleBarOverlay:
      platform === 'win32' ? { color: '#00000000', symbolColor: '#E7EAF2', height: CHROME_HEIGHT } : undefined,
    backgroundColor: '#00000000',
    vibrancy: platform === 'darwin' ? 'under-window' : undefined,
    visualEffectState: platform === 'darwin' ? 'active' : undefined,
    roundedCorners: true,
  })

  // Windows 11 Mica — graceful degradation on Win 10
  if (platform === 'win32') {
    try {
      // eslint-disable-next-line @typescript-eslint/no-var-requires
      const { setMica } = require('mica-electron')
      setMica(win, 'dark')
    } catch (_) {
      /* Win 10 / unavailable — skip silently */
    }
  }

  const [w, h] = win.getContentSize()
  const preloadPath = join(__dirname, '../preload/index.js')

  // ── z=0: Wallpaper view ───────────────────────────────────
  const wallpaperView = new WebContentsView({
    webPreferences: { contextIsolation: true, sandbox: true, nodeIntegration: false },
  })
  wallpaperView.setBackgroundColor('#0B0D12')
  wallpaperView.setBounds({ x: 0, y: 0, width: w, height: h })
  if (is.dev) {
    wallpaperView.webContents.loadURL(
      `${process.env['ELECTRON_RENDERER_URL']}/wallpaper.html`,
    ).catch(() => wallpaperView.webContents.loadURL(AURA_URLS.WALLPAPER))
  } else {
    wallpaperView.webContents.loadURL(AURA_URLS.WALLPAPER)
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
      nodeIntegration: false,
    },
  })
  chromeView.setBackgroundColor('#00000000')
  chromeView.setBounds({ x: 0, y: -CHROME_HEIGHT, width: w, height: CHROME_HEIGHT })
  if (is.dev && process.env['ELECTRON_RENDERER_URL']) {
    chromeView.webContents.loadURL(`${process.env['ELECTRON_RENDERER_URL']}/chrome.html`)
  } else {
    chromeView.webContents.loadURL(AURA_URLS.CHROME)
  }
  win.contentView.addChildView(chromeView)

  // ── z=top: Overlay (wheel + command bar + hover hint) ─────
  const overlayView = new WebContentsView({
    webPreferences: {
      preload: preloadPath,
      contextIsolation: true,
      sandbox: true,
      nodeIntegration: false,
    },
  })
  overlayView.setBackgroundColor('#00000000')
  overlayView.setBounds({ x: 0, y: 0, width: w, height: h })
  if (is.dev && process.env['ELECTRON_RENDERER_URL']) {
    overlayView.webContents.loadURL(`${process.env['ELECTRON_RENDERER_URL']}/overlay.html`)
  } else {
    overlayView.webContents.loadURL(AURA_URLS.OVERLAY)
  }
  // Overlay is fully transparent — pointer events handled by CSS pointer-events:none
  // in the renderer. No setIgnoreMouseEvents needed here.
  win.contentView.addChildView(overlayView)

  // Wire up tabManager references
  tabManager.init(chromeView, overlayView)

  // Keyboard shortcuts (wheel, Cmd+K, Cmd+L)
  registerShortcuts(win, chromeView, overlayView, tabManager)

  // Handle window resize — all views must be re-laid out manually
  win.on('resize', () => {
    const [nw, nh] = win.getContentSize()
    wallpaperView.setBounds({ x: 0, y: 0, width: nw, height: nh })
    overlayView.setBounds({ x: 0, y: 0, width: nw, height: nh })
    tabManager.relayout()
  })

  win.on('show', () => {
    tabManager.create(AURA_URLS.NEWTAB)
  })

  win.show()

  win.on('closed', () => {
    tabManager.destroyAll()
  })

  return { win, tabManager, overlayView }
}
