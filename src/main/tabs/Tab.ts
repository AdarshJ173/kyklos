import { WebContentsView, session } from 'electron'
import { EventEmitter } from 'node:events'
import { join } from 'node:path'
import type { TabModel } from '../../shared/models'

export class Tab extends EventEmitter {
  readonly id: string
  readonly view: WebContentsView
  title = 'New Tab'
  url = ''
  faviconUrl = ''
  pinned = false
  muted = false
  loading = false
  canGoBack = false
  canGoForward = false
  readonly partition: string
  readonly createdAt: number

  constructor(opts: { partition?: string } = {}) {
    super()
    this.id = crypto.randomUUID()
    this.partition = opts.partition ?? 'persist:default'
    this.createdAt = Date.now()

    this.view = new WebContentsView({
      webPreferences: {
        session: session.fromPartition(this.partition),
        preload: join(__dirname, '../../preload/site.js'),
        contextIsolation: true,
        sandbox: true,
        nodeIntegration: false,
        webviewTag: false,
        spellcheck: true,
      },
    })

    this.view.setBackgroundColor('#0B0D12')

    const wc = this.view.webContents

    wc.on('page-title-updated', (_e, t) => {
      this.title = t
      this.emit('update')
    })
    wc.on('page-favicon-updated', (_e, urls) => {
      this.faviconUrl = urls[0] ?? ''
      this.emit('update')
    })
    wc.on('did-navigate', (_e, u) => {
      this.url = u
      this.loading = false
      this.canGoBack = wc.navigationHistory.canGoBack()
      this.canGoForward = wc.navigationHistory.canGoForward()
      this.emit('update')
    })
    wc.on('did-navigate-in-page', (_e, u) => {
      this.url = u
      this.canGoBack = wc.navigationHistory.canGoBack()
      this.canGoForward = wc.navigationHistory.canGoForward()
      this.emit('update')
    })
    wc.on('did-start-loading', () => {
      this.loading = true
      this.emit('update')
    })
    wc.on('did-stop-loading', () => {
      this.loading = false
      this.emit('update')
    })
    wc.on('did-fail-load', () => {
      this.loading = false
      this.emit('update')
    })
  }

  loadURL(url: string): Promise<void> {
    this.url = url
    this.loading = true
    this.emit('update')
    return this.view.webContents.loadURL(url)
  }

  goBack(): void {
    if (this.view.webContents.navigationHistory.canGoBack()) {
      this.view.webContents.navigationHistory.goBack()
    }
  }

  goForward(): void {
    if (this.view.webContents.navigationHistory.canGoForward()) {
      this.view.webContents.navigationHistory.goForward()
    }
  }

  reload(): void {
    this.view.webContents.reload()
  }

  stop(): void {
    this.view.webContents.stop()
  }

  setMuted(muted: boolean): void {
    this.muted = muted
    this.view.webContents.setAudioMuted(muted)
    this.emit('update')
  }

  setPinned(pinned: boolean): void {
    this.pinned = pinned
    this.emit('update')
  }

  toModel(): TabModel {
    return {
      id: this.id,
      url: this.url,
      title: this.title,
      faviconUrl: this.faviconUrl,
      pinned: this.pinned,
      muted: this.muted,
      loading: this.loading,
      canGoBack: this.canGoBack,
      canGoForward: this.canGoForward,
      partition: this.partition,
      createdAt: this.createdAt,
    }
  }

  destroy(): void {
    this.view.webContents.close()
  }
}
