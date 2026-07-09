import { BaseWindow, WebContentsView, screen, app } from 'electron'
import { TabManager } from './tabs/TabManager'
import { IPC } from '../shared/ipc-contract'
import { getDb } from './services/db'
import { addBookmark } from './services/BookmarkService'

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
  const shift = input.shift
  const key = input.key.toLowerCase()

  // ── Alt hold → Radial Wheel ──────────────────────────────────────────────
  if (input.type === 'keyDown' && input.key === 'Alt' && !holdActive) {
    holdActive = true
    const pos = getCursorInWindow(win)
    overlayView.webContents.send(IPC.WHEEL_OPEN, pos)
    event.preventDefault()
    return
  }
  if (input.type === 'keyUp' && input.key === 'Alt' && holdActive) {
    holdActive = false
    overlayView.webContents.send(IPC.WHEEL_CLOSE)
    event.preventDefault()
    return
  }

  // Escape → close command bar / wheel
  if (input.type === 'keyDown' && input.key === 'Escape') {
    overlayView.webContents.send('commandbar:close')
    if (holdActive) {
      holdActive = false
      overlayView.webContents.send(IPC.WHEEL_CLOSE)
    }
    return
  }

  // Only handle actions on keyDown
  if (input.type !== 'keyDown') return

  // 1. Ctrl + Shift + T → Reopen Last Closed Tab
  if (key === 't' && ctrl && shift) {
    tabManager.reopenLastClosedTab()
    event.preventDefault()
    return
  }

  // 2. Ctrl + T → New Tab
  if (key === 't' && ctrl && !shift) {
    tabManager.create()
    event.preventDefault()
    return
  }

  // 3. Ctrl + W → Close Current Tab
  if (key === 'w' && ctrl) {
    const active = tabManager.getActive()
    if (active) tabManager.close(active.id)
    event.preventDefault()
    return
  }

  // 4. Ctrl + Shift + R or Ctrl + F5 → Hard Reload (ignoring cache)
  if ((key === 'r' && ctrl && shift) || (key === 'f5' && ctrl)) {
    const active = tabManager.getActive()
    if (active) active.view.webContents.reloadIgnoringCache()
    event.preventDefault()
    return
  }

  // 5. Ctrl + R or F5 → Normal Reload
  if ((key === 'r' && ctrl && !shift) || (key === 'f5' && !ctrl)) {
    tabManager.getActive()?.reload()
    event.preventDefault()
    return
  }

  // 6. Ctrl + Tab or Ctrl + PageDown → Next Tab
  if ((key === 'tab' && ctrl && !shift) || (key === 'pagedown' && ctrl)) {
    tabManager.activateNextTab()
    event.preventDefault()
    return
  }

  // 7. Ctrl + Shift + Tab or Ctrl + PageUp → Prev Tab
  if ((key === 'tab' && ctrl && shift) || (key === 'pageup' && ctrl)) {
    tabManager.activatePrevTab()
    event.preventDefault()
    return
  }

  // 8. Ctrl + L / Alt + D / F6 → Focus URL Bar
  if ((key === 'l' && ctrl) || (key === 'd' && input.alt) || key === 'f6') {
    chromeView.webContents.send(IPC.CHROME_FOCUS_URL)
    tabManager.setChromeRevealed(true)
    event.preventDefault()
    return
  }

  // 9. Alt + LeftArrow → Go Back
  if (key === 'left' && input.alt) {
    const active = tabManager.getActive()
    if (active && active.view.webContents.navigationHistory.canGoBack()) {
      active.view.webContents.navigationHistory.goBack()
    }
    event.preventDefault()
    return
  }

  // 10. Alt + RightArrow → Go Forward
  if (key === 'right' && input.alt) {
    const active = tabManager.getActive()
    if (active && active.view.webContents.navigationHistory.canGoForward()) {
      active.view.webContents.navigationHistory.goForward()
    }
    event.preventDefault()
    return
  }

  // 11. Ctrl + D → Add Bookmark
  if (key === 'd' && ctrl && !input.alt && !shift) {
    const active = tabManager.getActive()
    if (active && active.url && !active.url.startsWith('aura:')) {
      addBookmark(getDb(), { url: active.url, title: active.title })
      chromeView.webContents.send('bookmarks:updated') // notify chrome bar
    }
    event.preventDefault()
    return
  }

  // 12. Ctrl + Equals / Shift + Plus → Zoom In
  if ((key === '=' || key === '+') && ctrl) {
    const active = tabManager.getActive()
    if (active) {
      const current = active.view.webContents.getZoomLevel()
      active.view.webContents.setZoomLevel(current + 0.5)
    }
    event.preventDefault()
    return
  }

  // 13. Ctrl + Minus → Zoom Out
  if (key === '-' && ctrl) {
    const active = tabManager.getActive()
    if (active) {
      const current = active.view.webContents.getZoomLevel()
      active.view.webContents.setZoomLevel(current - 0.5)
    }
    event.preventDefault()
    return
  }

  // 14. Ctrl + 0 → Reset Zoom
  if (key === '0' && ctrl) {
    const active = tabManager.getActive()
    if (active) {
      active.view.webContents.setZoomLevel(0)
    }
    event.preventDefault()
    return
  }

  // 15. Ctrl + Shift + I or F12 → Toggle DevTools
  if ((key === 'i' && ctrl && shift) || key === 'f12') {
    const active = tabManager.getActive()
    if (active) {
      const wc = active.view.webContents
      if (wc.isDevToolsOpened()) {
        wc.closeDevTools()
      } else {
        wc.openDevTools({ mode: 'detach' })
      }
    }
    event.preventDefault()
    return
  }

  // 16. Ctrl + K → Open Command Bar
  if (key === 'k' && ctrl) {
    overlayView.webContents.send('commandbar:open')
    event.preventDefault()
    return
  }

  // 17. Ctrl + 1..9 → Switch to Tab N
  if (ctrl && /^[1-9]$/.test(input.key)) {
    const idx = parseInt(input.key, 10) - 1
    tabManager.activateByIndex(idx)
    event.preventDefault()
    return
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
  app.on('web-contents-created', (_e, wc) => {
    wc.on('before-input-event', (event, input) => {
      const ctrl = input.control || input.meta
      const key = input.key.toLowerCase()

      const isTabShortcut =
        (input.key === 'Alt') ||
        ['escape', 'f5', 'f12', 'f6'].includes(key) ||
        (ctrl && ['k', 'l', 't', 'w', 'r', 'tab', '=', '+', '-', '0', 'd', 'i', 'pagedown', 'pageup'].includes(key)) ||
        (ctrl && /^[1-9]$/.test(input.key)) ||
        (input.alt && ['left', 'right', 'd'].includes(key))

      if (!isTabShortcut) return
      handleCommonShortcuts(input, event, win, overlayView, chromeView, tabManager)
    })
  })
}
