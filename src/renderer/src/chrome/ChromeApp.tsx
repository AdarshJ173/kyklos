import { useEffect, useState, useRef, useCallback } from 'react'
import {
  ArrowLeft, ArrowRight, RotateCw, X, Shield, BookmarkPlus, MoreHorizontal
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
  const inputRef = useRef<HTMLInputElement>(null)

  // Sync URL input with navigation state
  useEffect(() => {
    if (!focused) setUrlInput(chromeState.url)
  }, [chromeState.url, focused])

  // Subscribe to chrome state pushes
  useEffect(() => {
    const unsub = window.aura.chrome.onState((s: ChromeState) => {
      if (!focused) setUrlInput(s.url)
    })
    return () => {
      unsub()
    }
  }, [focused])

  // Focus URL bar on Cmd+L
  useEffect(() => {
    const unsub = window.aura.chrome.onFocusUrl(() => {
      setTimeout(() => {
        inputRef.current?.focus()
        inputRef.current?.select()
      }, 50)
    })
    return () => {
      unsub()
    }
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

  const bookmarkCurrent = async () => {
    if (!chromeState.url || chromeState.url.startsWith('aura:')) return
    await window.aura.bookmarks.add({
      url: chromeState.url,
      title: chromeState.title || chromeState.url,
    })
  }

  return (
    <div className="chrome-root titlebar-drag">
      <div className="chrome-bar glass">
        {/* Traffic light area (macOS) */}
        <div className="traffic-light-spacer no-drag" />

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
          {chromeState.loading && <div className="loading-spinner" />}
        </div>

        {/* Action buttons */}
        <div className="chrome-actions no-drag">
          <button className="nav-btn" onClick={bookmarkCurrent} title="Bookmark">
            <BookmarkPlus size={14} />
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
          title="New tab"
        >
          +
        </button>
      </div>

      {/* Tab strip */}
      <div className="tab-strip no-drag">
        {tabs.map((tab) => (
          <div
            key={tab.id}
            className={`tab-pill ${tab.id === activeId ? 'active' : ''} ${tab.pinned ? 'pinned' : ''}`}
            onClick={() => window.aura.tabs.activate(tab.id)}
          >
            {tab.faviconUrl && (
              <img src={tab.faviconUrl} className="tab-favicon" alt="" width={12} height={12} />
            )}
            {!tab.pinned && (
              <span className="tab-title truncate">{tab.title || 'New Tab'}</span>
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
