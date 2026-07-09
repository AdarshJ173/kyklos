import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { Search, Clock, Plus, Star } from 'lucide-react'
import { useIpcBootstrap } from '../hooks/useIpc'
import type { HistoryEntry, Bookmark } from '../../../shared/models'
import './newtab.css'

const SPEED_DIAL = [
  { label: 'Google', url: 'https://google.com', color: '#4285F4' },
  { label: 'GitHub', url: 'https://github.com', color: '#6e40c9' },
  { label: 'YouTube', url: 'https://youtube.com', color: '#FF0000' },
  { label: 'Twitter/X', url: 'https://x.com', color: '#1DA1F2' },
  { label: 'Reddit', url: 'https://reddit.com', color: '#FF4500' },
  { label: 'Notion', url: 'https://notion.so', color: '#000000' }
]

export default function NewTabApp() {
  useIpcBootstrap()
  const [query, setQuery] = useState('')
  const [recent, setRecent] = useState<HistoryEntry[]>([])
  const [bookmarks, setBookmarks] = useState<Bookmark[]>([])
  const [time, setTime] = useState(new Date())

  useEffect(() => {
    window.aura.history
      .search('')
      .then(setRecent)
      .catch(() => {})
    window.aura.bookmarks
      .list()
      .then(setBookmarks)
      .catch(() => {})
  }, [])

  useEffect(() => {
    const id = setInterval(() => setTime(new Date()), 1000)
    return () => clearInterval(id)
  }, [])

  const navigate = (url: string) => {
    // newtab page doesn't have activeId directly — tell main to navigate
    // We rely on the active tab being this newtab page
    window.aura.tabs.snapshot().then((state) => {
      if (state.activeId) window.aura.tabs.navigate(state.activeId, url)
    })
  }

  const onSearch = (e: React.FormEvent) => {
    e.preventDefault()
    if (!query.trim()) return
    const url =
      query.includes('.') && !query.includes(' ')
        ? `https://${query}`
        : `https://www.google.com/search?q=${encodeURIComponent(query)}`
    navigate(url)
  }

  const hours = time.getHours().toString().padStart(2, '0')
  const mins = time.getMinutes().toString().padStart(2, '0')

  return (
    <div className="newtab-root">
      {/* Clock */}
      <motion.div
        className="newtab-clock"
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.05, duration: 0.4 }}
      >
        <span className="clock-time">
          {hours}:{mins}
        </span>
        <span className="clock-date">
          {time.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}
        </span>
      </motion.div>

      {/* Search bar */}
      <motion.form
        className="newtab-search-wrap"
        onSubmit={onSearch}
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1, duration: 0.4 }}
      >
        <div className="newtab-search glass">
          <Search size={18} className="search-icon" />
          <input
            className="search-input"
            placeholder="Search the web or type a URL"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            autoFocus
          />
        </div>
      </motion.form>

      {/* Speed Dial */}
      <motion.div
        className="speed-dial"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.15, duration: 0.4 }}
      >
        {SPEED_DIAL.map((site) => (
          <button
            key={site.url}
            className="dial-item glass-subtle"
            onClick={() => navigate(site.url)}
          >
            <div className="dial-icon" style={{ background: site.color + '22', color: site.color }}>
              {site.label[0]}
            </div>
            <span className="dial-label">{site.label}</span>
          </button>
        ))}
        <button className="dial-item glass-subtle" onClick={() => navigate('aura://settings/')}>
          <div
            className="dial-icon"
            style={{ background: 'rgba(122,162,255,0.1)', color: 'var(--color-accent)' }}
          >
            <Plus size={18} />
          </div>
          <span className="dial-label">Add site</span>
        </button>
      </motion.div>

      {/* Recent & Bookmarks */}
      <motion.div
        className="newtab-bottom"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.25, duration: 0.4 }}
      >
        {/* Recent history */}
        {recent.length > 0 && (
          <section className="newtab-section">
            <h2 className="section-title">
              <Clock size={13} /> Recent
            </h2>
            <div className="recent-list">
              {recent.slice(0, 6).map((h) => (
                <button key={h.id} className="recent-item" onClick={() => navigate(h.url)}>
                  {h.faviconUrl && <img src={h.faviconUrl} width={14} height={14} alt="" />}
                  <span className="truncate">{h.title || h.url}</span>
                </button>
              ))}
            </div>
          </section>
        )}

        {/* Bookmarks */}
        {bookmarks.length > 0 && (
          <section className="newtab-section">
            <h2 className="section-title">
              <Star size={13} /> Bookmarks
            </h2>
            <div className="recent-list">
              {bookmarks.slice(0, 6).map((b) => (
                <button key={b.id} className="recent-item" onClick={() => navigate(b.url)}>
                  {b.faviconUrl && <img src={b.faviconUrl} width={14} height={14} alt="" />}
                  <span className="truncate">{b.title || b.url}</span>
                </button>
              ))}
            </div>
          </section>
        )}
      </motion.div>

      {/* Hint */}
      <div className="newtab-hint">
        <kbd>Alt</kbd> radial wheel · <kbd>Ctrl+K</kbd> command bar · hover top edge for URL bar
      </div>
    </div>
  )
}
