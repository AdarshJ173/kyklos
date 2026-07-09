import { useState, useEffect, useCallback, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Search, Clock, Bookmark, Globe, Zap, Key } from 'lucide-react'
import { useUiStore } from '../stores/uiStore'
import { useTabsStore } from '../stores/tabsStore'
import type { SearchResult } from '../../../shared/models'
import './commandbar.css'

function useDebounce<T>(value: T, delay: number): T {
  const [debounced, setDebounced] = useState(value)
  useEffect(() => {
    const id = setTimeout(() => setDebounced(value), delay)
    return () => clearTimeout(id)
  }, [value, delay])
  return debounced
}

export function CommandBar() {
  const open = useUiStore((s) => s.commandBarOpen)
  const setOpen = useUiStore((s) => s.setCommandBarOpen)
  const { activeId } = useTabsStore()

  const [query, setQuery] = useState('')
  const [results, setResults] = useState<SearchResult[]>([])
  const [selectedIdx, setSelectedIdx] = useState(0)
  const [loading, setLoading] = useState(false)
  const [hasApiKey, setHasApiKey] = useState(true) // optimistic
  const inputRef = useRef<HTMLInputElement>(null)
  const debouncedQuery = useDebounce(query, 120)

  // Check API key on open
  useEffect(() => {
    if (!open || !window.aura) return
    window.aura.settings.get().then((s) => {
      setHasApiKey(s.hasOpenRouterKey)
    }).catch(() => {})
  }, [open])

  // Reset and focus when opened
  useEffect(() => {
    if (!open) return
    const t = window.setTimeout(() => {
      setQuery('')
      setResults([])
      setSelectedIdx(0)
      inputRef.current?.focus()
    }, 30)
    return () => window.clearTimeout(t)
  }, [open])

  // Search on debounced query
  useEffect(() => {
    if (!open || !window.aura) return
    let cancelled = false

    if (!debouncedQuery.trim()) {
      window.aura.history.search('').then((h) => {
        if (cancelled) return
        setResults(
          h
            .map((e) => ({
              id: e.id,
              type: 'history' as const,
              url: e.url,
              title: e.title,
              description: '',
              faviconUrl: e.faviconUrl,
              score: 1
            }))
            .slice(0, 8)
        )
      }).catch(() => {})
      return () => { cancelled = true }
    }

    const t = window.setTimeout(() => {
      setLoading(true)
      // Fuzzy search first (fast)
      window.aura.search.fuzzy(debouncedQuery).then((r) => {
        if (cancelled) return
        setResults(r)
        setSelectedIdx(0)
      }).catch(() => {})

      // Semantic search overlays on top if API key present
      if (hasApiKey) {
        window.aura.search
          .semantic(debouncedQuery)
          .then((r) => {
            if (cancelled) return
            setResults(r)
            setSelectedIdx(0)
          })
          .catch(() => { /* no api key — silently ignore */ })
          .finally(() => {
            if (!cancelled) setLoading(false)
          })
      } else {
        setLoading(false)
      }
    }, 0)

    return () => {
      cancelled = true
      window.clearTimeout(t)
    }
  }, [debouncedQuery, open, hasApiKey])

  const close = useCallback(() => {
    setOpen(false)
    if (window.aura) window.aura.overlay.setCaptureMode(false)
  }, [setOpen])

  const commit = useCallback(
    (result?: SearchResult) => {
      const target = result ?? results[selectedIdx]
      if (!target) {
        if (!activeId || !window.aura) return
        window.aura.tabs.navigate(activeId, query)
        close()
        return
      }
      if (!window.aura) return
      if (target.type === 'tab') {
        window.aura.tabs.activate(target.id)
      } else {
        if (activeId) window.aura.tabs.navigate(activeId, target.url)
      }
      close()
    },
    [results, selectedIdx, activeId, query, close]
  )

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') { close(); return }
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setSelectedIdx((i) => Math.min(i + 1, results.length - 1))
    }
    if (e.key === 'ArrowUp') {
      e.preventDefault()
      setSelectedIdx((i) => Math.max(i - 1, 0))
    }
    if (e.key === 'Enter') { e.preventDefault(); commit() }
    if (e.key === 'Tab') {
      e.preventDefault()
      if (window.aura) window.aura.tabs.create()
      close()
    }
  }

  const TypeIcon = ({ type }: { type: SearchResult['type'] }) => {
    if (type === 'history') return <Clock size={12} />
    if (type === 'bookmark') return <Bookmark size={12} />
    return <Globe size={12} />
  }

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            className="cmd-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.12 }}
            onClick={close}
          />
          <motion.div
            className="cmd-panel glass-strong"
            initial={{ opacity: 0, y: -20, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -20, scale: 0.97 }}
            transition={{ type: 'spring', stiffness: 380, damping: 32 }}
          >
            <div className="cmd-input-row">
              <Search size={16} className="cmd-search-icon" />
              <input
                ref={inputRef}
                className="cmd-input"
                placeholder="Search tabs, bookmarks, history, or type a URL…"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={onKeyDown}
                spellCheck={false}
                autoComplete="off"
              />
              {loading && <div className="cmd-spinner" />}
              {hasApiKey && !loading && (
                <span className="cmd-ai-badge" title="Semantic AI search active">
                  <Zap size={10} /> AI
                </span>
              )}
              <kbd className="cmd-hint">ESC to close</kbd>
            </div>

            {/* No API key warning */}
            {!hasApiKey && debouncedQuery && (
              <div className="cmd-no-key">
                <Key size={12} />
                <span>Add an OpenRouter API key in <strong>Settings → AI</strong> to enable semantic search</span>
              </div>
            )}

            {results.length > 0 && (
              <div className="cmd-results">
                {results.map((r, i) => (
                  <div
                    key={r.id}
                    className={`cmd-result ${i === selectedIdx ? 'selected' : ''}`}
                    onClick={() => commit(r)}
                    onMouseEnter={() => setSelectedIdx(i)}
                  >
                    <div className="cmd-result-icon">
                      {r.faviconUrl ? (
                        <img src={r.faviconUrl} width={14} height={14} alt="" />
                      ) : (
                        <TypeIcon type={r.type} />
                      )}
                    </div>
                    <div className="cmd-result-text">
                      <span className="cmd-result-title">{r.title || r.url}</span>
                      <span className="cmd-result-url truncate">{r.url}</span>
                    </div>
                    <div className="cmd-result-type">
                      <TypeIcon type={r.type} />
                    </div>
                  </div>
                ))}
              </div>
            )}

            {results.length === 0 && debouncedQuery && !loading && (
              <div className="cmd-empty">
                <Globe size={20} style={{ opacity: 0.3 }} />
                <span>Press Enter to search for &ldquo;{debouncedQuery.slice(0, 40)}&rdquo;</span>
              </div>
            )}

            <div className="cmd-footer">
              <span className="cmd-footer-hint">↑↓ navigate · Enter open · Tab new tab · Ctrl+K close</span>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  )
}
