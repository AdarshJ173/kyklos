import { protocol } from 'electron'
import { join } from 'node:path'
import { readFileSync, existsSync } from 'node:fs'

const MIME: Record<string, string> = {
  '.html': 'text/html',
  '.js':   'text/javascript',
  '.mjs':  'text/javascript',
  '.css':  'text/css',
  '.png':  'image/png',
  '.jpg':  'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.svg':  'image/svg+xml',
  '.ico':  'image/x-icon',
  '.woff2':'font/woff2',
  '.woff': 'font/woff',
  '.json': 'application/json',
  '.webp': 'image/webp',
}

// In dev, renderer is served by Vite dev server, so protocol only needed in prod.
// In prod, all renderer HTMLs land in out/renderer/<name>/index.html
function getRendererBase(): string {
  return join(__dirname, '../../renderer')
}

export function registerAuraProtocol(): void {
  protocol.handle('aura', (request) => {
    const url = new URL(request.url)
    const host = url.hostname // chrome | overlay | newtab | settings | wallpaper
    const pathname = url.pathname === '/' ? '/index.html' : url.pathname

    // Serve from renderer output directory
    const base = getRendererBase()
    const filePath = join(base, host, pathname)

    // Security: prevent traversal
    if (!filePath.startsWith(base)) {
      return new Response('Forbidden', { status: 403 })
    }

    const ext = filePath.slice(filePath.lastIndexOf('.'))
    const contentType = MIME[ext] ?? 'application/octet-stream'

    try {
      if (existsSync(filePath)) {
        const data = readFileSync(filePath)
        return new Response(data, { headers: { 'content-type': contentType } })
      }
      // SPA fallback → index.html
      const indexPath = join(base, host, 'index.html')
      if (existsSync(indexPath)) {
        const data = readFileSync(indexPath)
        return new Response(data, { headers: { 'content-type': 'text/html' } })
      }
      return new Response('Not found', { status: 404 })
    } catch {
      return new Response('Internal error', { status: 500 })
    }
  })
}
