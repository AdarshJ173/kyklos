import { BaseWindow, WebContentsView, screen } from 'electron'
import { TabManager } from './tabs/TabManager'
import { IPC } from '../shared/ipc-contract'

let holdActive = false

function getCursorInWindow(win: BaseWindow): { x: number; y: number } {
  const cursor = screen.getCursorScreenPoint()
  const bounds = win.getBounds()
  return {
    x: cursor.x - bounds.x,
    y: cursor.y - bounds.y,
  }
}

export function registerShortcuts(
  win: BaseWindow,
  chromeView: WebContentsView,
  overlayView: WebContentsView,
  tabManager: TabManager,
): void {
  // ── Alt hold → Radial Wheel ──────────────────────────────────────────────
  // We listen on overlay webContents. Overlay CSS sets pointer-events:none by
  // default; we toggle window-level capture via win.setIgnoreMouseEvents.
  overlayView.webContents.on('before-input-event', (event, input) => {
    if (input.type === 'keyDown' && input.key === 'Alt' && !holdActive) {
      holdActive = true
      const pos = getCursorInWindow(win)
      overlayView.webContents.send(IPC.WHEEL_OPEN, pos)
      // Disable window click-through so overlay can receive mouse events
      win.setIgnoreMouseEvents(false)
      event.preventDefault()
    }
    if (input.type === 'keyUp' && input.key === 'Alt' && holdActive) {
      holdActive = false
      overlayView.webContents.send(IPC.WHEEL_CLOSE)
      event.preventDefault()
    }

    // Ctrl/Cmd+K → Command bar
    if (
      input.type === 'keyDown' &&
      input.key === 'k' &&
      (input.control || input.meta)
    ) {
      overlayView.webContents.send('commandbar:open')
      event.preventDefault()
    }

    // Escape → close command bar / wheel
    if (input.type === 'keyDown' && input.key === 'Escape') {
      overlayView.webContents.send('commandbar:close')
      if (holdActive) {
        holdActive = false
        overlayView.webContents.send(IPC.WHEEL_CLOSE)
      }
    }
  })

  // Cmd+L → focus URL bar on chrome view
  chromeView.webContents.on('before-input-event', (event, input) => {
    if (input.type === 'keyDown' && input.key === 'l' && (input.control || input.meta)) {
      chromeView.webContents.send(IPC.CHROME_FOCUS_URL)
      tabManager.setChromeRevealed(true)
      event.preventDefault()
    }
  })
}
