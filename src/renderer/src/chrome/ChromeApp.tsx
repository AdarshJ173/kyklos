import { useEffect, useState, useRef, useCallback } from 'react'
import {
  ArrowLeft, ArrowRight, RotateCw, X, Shield, Bookmark, BookmarkPlus, MoreHorizontal
} from 'lucide-react'
import { useUiStore } from '../stores/uiStore'
import { useTabsStore } from '../stores/tabsStore'
import { useIpcBootstrap } from '../hooks/useIpc'
import type { ChromeState } from '../../../shared/models'
import './chrome.css'

export default function ChromeApp() {
  useIpcBootstrap()
  const chromeState = useUiStore((s) => s.chromeState)
  const { tabs, activeId } = useTabsStore()
  const [urlInput, setUrlInput] = useState('')
  const [focused, setFocused] = useState(false)
  const [bookmarked, setBookmarked] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)

  const isMac = navigator.userAgent.includes('Macintosh')
  const isWindows = navigator.userAgent.includes('Windows')

  // Sync URL input with navigation state
  useEffect(() => {
    if (!focused) setUrlInput(chromeState.url)
  }, [chromeState.url, focused])

  // Subscribe to chrome state pushes
  useEffect(() => {
    const unsub = window.aura.chrome.onState((s: ChromeState) => {
      if (!focused) setUrlInput(s.url)
    })
    return () => { unsub() }
  }, [focused])

  // Check bookmark state whenever URL changes
  useEffect(() => {
    if (!chromeState.url || chromeState.url.startsWith('aura:')) {
      setBookmarked(false)
      return
    }
    window.aura.bookmarks.isBookmarked(chromeState.url).then(setBookmarked).catch(() => {})
  }, [chromeState.url])

  // Focus URL bar on Cmd+L
  useEffect(() => {
    const unsub = window.aura.chrome.onFocusUrl(() => {
      setTimeout(() => {
        inputRef.current?.focus()
        inputRef.current?.select()
      }, 50)
    })
    return () => { unsub() }
  }, [])

  const navigate = useCallback((url: string) => {
    if (!activeId) return
    window.aura.tabs.navigate(activeId, url)
    setFocused(false)
    inputRef.current?.blur()
  }, [activeId])

  const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') navigate(urlInput)
    if (e.key === 'Escape') {
      setUrlInput(chromeState.url)
      setFocused(false)
      inputRef.current?.blur()
    }
  }

  const toggleBookmark = async () => {
    if (!chromeState.url || chromeState.url.startsWith('aura:')) return
    if (bookmarked) {
      // Find bookmark id and remove — for now use list to find by URL
      const list = await window.aura.bookmarks.list()
      const bm = list.find((b) => b.url === chromeState.url)
      if (bm) {
        await window.aura.bookmarks.remove(bm.id)
        setBookmarked(false)
      }
    } else {
      await window.aura.bookmarks.add({
        url: chromeState.url,
        title: chromeState.title || chromeState.url
      })
      setBookmarked(true)
    }
  }

  // Suppress unused tabs warning — tabs is used for count display
  void tabs

  return (
    <div className="chrome-root titlebar-drag">
      {/* Loading progress bar */}
      {chromeState.loading && <div className="chrome-progress" />}

      <div className="chrome-bar glass">
        {/* Traffic light area (macOS only) */}
        {isMac && <div className="traffic-light-spacer no-drag" />}

        {/* Navigation buttons */}
        <div className="nav-buttons no-drag">
          <button
            className="nav-btn"
            onClick={() => activeId && window.aura.tabs.goBack(activeId)}
            disabled={!chromeState.canGoBack}
            title="Go back"
          >
            <ArrowLeft size={14} />
          </button>
          <button
            className="nav-btn"
            onClick={() => activeId && window.aura.tabs.goForward(activeId)}
            disabled={!chromeState.canGoForward}
            title="Go forward"
          >
            <ArrowRight size={14} />
          </button>
          <button
            className="nav-btn"
            onClick={() => {
              if (chromeState.loading) {
                activeId && window.aura.tabs.stop(activeId)
              } else {
                activeId && window.aura.tabs.reload(activeId)
              }
            }}
            title={chromeState.loading ? 'Stop' : 'Reload'}
          >
            {chromeState.loading ? <X size={14} /> : <RotateCw size={14} />}
          </button>
        </div>

        {/* URL bar */}
        <div className={`url-bar-wrap no-drag ${focused ? 'focused' : ''}`}>
          <Shield size={12} className="ssl-icon" />
          <input
            ref={inputRef}
            className="url-input"
            value={urlInput}
            onChange={(e) => setUrlInput(e.target.value)}
            onFocus={() => {
              setFocused(true)
              setTimeout(() => inputRef.current?.select(), 0)
            }}
            onBlur={() => {
              setFocused(false)
              setUrlInput(chromeState.url)
            }}
            onKeyDown={onKeyDown}
            placeholder="Search or type a URL"
            spellCheck={false}
            autoComplete="off"
          />
        </div>

        {/* Action buttons */}
        <div className="chrome-actions no-drag">
          <button
            className={`nav-btn bookmark-btn ${bookmarked ? 'bookmarked' : ''}`}
            onClick={toggleBookmark}
            title={bookmarked ? 'Remove bookmark' : 'Bookmark this page'}
          >
            {bookmarked ? <Bookmark size={14} fill="currentColor" /> : <BookmarkPlus size={14} />}
          </button>
          <button
            className="nav-btn"
            onClick={() => activeId && window.aura.tabs.navigate(activeId, 'aura://settings/')}
            title="Settings"
          >
            <MoreHorizontal size={14} />
          </button>
        </div>

        {/* New tab button */}
        <button
          className="new-tab-btn no-drag"
          onClick={() => window.aura.tabs.create()}
          title="New tab (Ctrl+T)"
        >
          +
        </button>

        {/* Windows Caption Buttons spacer */}
        {isWindows && <div className="window-controls-spacer no-drag" />}
      </div>

      {/* Tab strip */}
      <div className="tab-strip no-drag">
        {tabs.map((tab) => (
          <div
            key={tab.id}
            className={`tab-pill ${tab.id === activeId ? 'active' : ''} ${tab.pinned ? 'pinned' : ''} ${tab.loading ? 'loading' : ''}`}
            onClick={() => window.aura.tabs.activate(tab.id)}
          >
            {tab.loading ? (
              <div className="tab-spinner" />
            ) : tab.faviconUrl ? (
              <img src={tab.faviconUrl} className="tab-favicon" alt="" width={12} height={12} />
            ) : null}
            {!tab.pinned && (
              <span className="tab-title truncate">{tab.title || 'New Tab'}</span>
            )}
            {tab.muted && !tab.pinned && (
              <span className="tab-muted-icon" title="Muted">🔇</span>
            )}
            {!tab.pinned && (
              <button
                className="tab-close"
                onClick={(e) => {
                  e.stopPropagation()
                  window.aura.tabs.close(tab.id)
                }}
              >
                ×
              </button>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}
