import { protocol, session } from 'electron'
import { join } from 'node:path'
import { readFileSync, existsSync } from 'node:fs'
import { is } from '@electron-toolkit/utils'

const MIME: Record<string, string> = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.mjs': 'text/javascript',
  '.css': 'text/css',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.json': 'application/json',
  '.webp': 'image/webp'
}

// In prod, all renderer HTMLs land in out/renderer/
function getRendererBase(): string {
  return join(__dirname, '../../renderer')
}

async function handleKyklosRequest(request: Request): Promise<Response> {
  const url = new URL(request.url)
  const host = url.hostname // chrome | overlay | newtab | settings | wallpaper
  const pathname = url.pathname

  // In dev, proxy requests to the Vite dev server if available
  if (is.dev && process.env['ELECTRON_RENDERER_URL']) {
    const devServerUrl = process.env['ELECTRON_RENDERER_URL']
    const targetUrl = (pathname === '/' || pathname === '/index.html')
      ? `${devServerUrl}/${host}.html`
      : `${devServerUrl}${pathname}`

    try {
      const response = await fetch(targetUrl)
      return response
    } catch (err) {
      console.error(`Kyklos protocol failed to fetch from dev server: ${targetUrl}`, err)
    }
  }

  // Serve from renderer output directory (Production)
  const base = getRendererBase()
  const filePath = (pathname === '/' || pathname === '/index.html')
    ? join(base, `${host}.html`)
    : join(base, pathname)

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
    // Fallback to the host's HTML file if path not found (SPA behavior per-view)
    const htmlPath = join(base, `${host}.html`)
    if (existsSync(htmlPath)) {
      const data = readFileSync(htmlPath)
      return new Response(data, { headers: { 'content-type': 'text/html' } })
    }
    return new Response('Not found', { status: 404 })
  } catch (err) {
    console.error(`Kyklos protocol error serving file ${filePath}:`, err)
    return new Response('Internal error', { status: 500 })
  }
}

export function registerKyklosProtocol(): void {
  // Bind to the default session (used by chrome, overlay, wallpaper)
  protocol.handle('kyklos', handleKyklosRequest)

  // Bind to the persist:default session partition (used by browser tab views)
  session.fromPartition('persist:default').protocol.handle('kyklos', handleKyklosRequest)
}

