import { app, protocol } from 'electron'
import { electronApp, optimizer } from '@electron-toolkit/utils'
import { registerKyklosProtocol } from './protocols/kyklos'
import { createMainWindow } from './window'
import { registerIpc } from './ipc/router'
import { openDb } from './services/db'
import { initAdBlocker } from './services/AdBlockerService'
import { initExtensionService } from './services/ExtensionService'

// Must be called before app is ready
protocol.registerSchemesAsPrivileged([
  {
    scheme: 'kyklos',
    privileges: {
      standard: true,
      secure: true,
      supportFetchAPI: true,
      corsEnabled: true,
      allowServiceWorkers: false
    }
  }
])

app.whenReady().then(async () => {
  electronApp.setAppUserModelId('com.kyklos.browser')

  app.on('browser-window-created', (_, window) => {
    optimizer.watchWindowShortcuts(window)
  })

  // Register kyklos:// protocol
  registerKyklosProtocol()

  // Open SQLite database
  const db = openDb()

  // Initialize ad blocker
  await initAdBlocker(db)

  // Initialize extensions
  initExtensionService(db)

  // Create the main frameless window + view stack
  const { win, tabManager, overlayView, wallpaperView } = createMainWindow()

  // Register all IPC handlers
  registerIpc(win, tabManager, overlayView, wallpaperView, db)

  app.on('activate', () => {
    createMainWindow()
  })
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit()
})

// Security: block new window navigation from web content
app.on('web-contents-created', (_e, contents) => {
  contents.setWindowOpenHandler(() => ({ action: 'deny' }))
  contents.on('will-navigate', (event, url) => {
    const parsed = new URL(url)
    const safe = ['kyklos:', 'https:', 'http:', 'file:', 'data:', 'blob:']
    if (!safe.includes(parsed.protocol)) event.preventDefault()
  })
  contents.on('console-message', (_event, level, message, line, sourceId) => {
    console.log(`[Renderer Console] [Level ${level}] ${message} (from ${sourceId}:${line})`)
  })
  contents.on('did-fail-load', (_event, errorCode, errorDescription, validatedURL) => {
    console.error(`[Renderer Load Failure] URL: ${validatedURL}, Error Code: ${errorCode}, Description: ${errorDescription}`)
  })
})
