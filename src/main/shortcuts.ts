import { BaseWindow, WebContentsView, screen, app } from 'electron'
import { TabManager } from './tabs/TabManager'
import { IPC } from '../shared/ipc-contract'

let holdActive = false

function getCursorInWindow(win: BaseWindow): { x: number; y: number } {
  const cursor = screen.getCursorScreenPoint()
  const bounds = win.getBounds()
  return {
    x: cursor.x - bounds.x,
    y: cursor.y - bounds.y
  }
}

function handleCommonShortcuts(
  input: Electron.Input,
  event: Electron.Event,
  win: BaseWindow,
  overlayView: WebContentsView,
  chromeView: WebContentsView,
  tabManager: TabManager
): void {
  const ctrl = input.control || input.meta

  // ── Alt hold → Radial Wheel ──────────────────────────────────────────────
  if (input.type === 'keyDown' && input.key === 'Alt' && !holdActive) {
    holdActive = true
    const pos = getCursorInWindow(win)
    overlayView.webContents.send(IPC.WHEEL_OPEN, pos)
    event.preventDefault()
  }
  if (input.type === 'keyUp' && input.key === 'Alt' && holdActive) {
    holdActive = false
    overlayView.webContents.send(IPC.WHEEL_CLOSE)
    event.preventDefault()
  }

  // Ctrl/Cmd+K → Command bar
  if (input.type === 'keyDown' && input.key === 'k' && ctrl) {
    overlayView.webContents.send('commandbar:open')
    event.preventDefault()
  }

  // Ctrl/Cmd+L → focus URL bar
  if (input.type === 'keyDown' && input.key === 'l' && ctrl) {
    chromeView.webContents.send(IPC.CHROME_FOCUS_URL)
    tabManager.setChromeRevealed(true)
    event.preventDefault()
  }

  // Ctrl/Cmd+T → new tab
  if (input.type === 'keyDown' && input.key === 't' && ctrl) {
    tabManager.create()
    event.preventDefault()
  }

  // Ctrl/Cmd+W → close active tab
  if (input.type === 'keyDown' && input.key === 'w' && ctrl) {
    const active = tabManager.getActive()
    if (active) tabManager.close(active.id)
    event.preventDefault()
  }

  // Ctrl/Cmd+R → reload
  if (input.type === 'keyDown' && input.key === 'r' && ctrl) {
    tabManager.getActive()?.reload()
    event.preventDefault()
  }

  // Ctrl/Cmd+1..9 → switch to tab N
  if (input.type === 'keyDown' && ctrl) {
    const n = parseInt(input.key, 10)
    if (n >= 1 && n <= 9) {
      tabManager.activateByIndex(n - 1)
      event.preventDefault()
    }
  }

  // Escape → close command bar / wheel
  if (input.type === 'keyDown' && input.key === 'Escape') {
    overlayView.webContents.send('commandbar:close')
    if (holdActive) {
      holdActive = false
      overlayView.webContents.send(IPC.WHEEL_CLOSE)
    }
  }
}

export function registerShortcuts(
  win: BaseWindow,
  chromeView: WebContentsView,
  overlayView: WebContentsView,
  tabManager: TabManager
): void {
  // Listen on chrome view (primary shortcut target when URL bar is visible)
  chromeView.webContents.on('before-input-event', (event, input) => {
    handleCommonShortcuts(input, event, win, overlayView, chromeView, tabManager)
  })

  // Listen on overlay view (wheel/commandbar shortcuts from any context)
  overlayView.webContents.on('before-input-event', (event, input) => {
    handleCommonShortcuts(input, event, win, overlayView, chromeView, tabManager)
  })

  // App-level hook to catch keyboard events from any active tab WebContents
  // This handles the Alt key when the user is browsing a website
  app.on('web-contents-created', (_e, wc) => {
    wc.on('before-input-event', (event, input) => {
      // Only handle Alt (wheel trigger) and modifier combos from tab content
      const ctrl = input.control || input.meta
      const isTabShortcut =
        (input.key === 'Alt') ||
        (ctrl && ['k', 'l', 't', 'w', 'r'].includes(input.key.toLowerCase())) ||
        (ctrl && /^[1-9]$/.test(input.key))

      if (!isTabShortcut) return
      handleCommonShortcuts(input, event, win, overlayView, chromeView, tabManager)
    })
  })
}
