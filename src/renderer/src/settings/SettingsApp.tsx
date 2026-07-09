import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { Palette, Zap, History, Shield, Info } from 'lucide-react'
import { useIpcBootstrap } from '../hooks/useIpc'
import './settings.css'

type Tab = 'ai' | 'appearance' | 'privacy' | 'about'

export default function SettingsApp() {
  useIpcBootstrap()
  const [activeTab, setActiveTab] = useState<Tab>('ai')
  const [apiKey, setApiKey] = useState('')
  const [apiKeyMasked, setApiKeyMasked] = useState(true)
  const [hasKey, setHasKey] = useState(false)
  const [saved, setSaved] = useState(false)
  const [theme, setTheme] = useState<'dark' | 'light' | 'system'>('dark')
  const [wallpaper, setWallpaper] = useState('mesh-1')

  useEffect(() => {
    window.aura.settings.get().then((s) => {
      setHasKey(s.hasOpenRouterKey)
      setTheme(s.theme)
      setWallpaper(s.wallpaper)
    })
  }, [])

  const saveApiKey = async () => {
    if (!apiKey.trim()) return
    await window.aura.settings.set('openRouterKey', apiKey.trim())
    setHasKey(true)
    setApiKey('')
    setSaved(true)
    setTimeout(() => setSaved(false), 2000)
  }

  const WALLPAPERS = ['mesh-1', 'mesh-2', 'mesh-3', 'mesh-4', 'mesh-5', 'mesh-6']
  const WALLPAPER_COLORS: Record<string, string[]> = {
    'mesh-1': ['#7AA2FF','#F7C6FF'],
    'mesh-2': ['#FFB347','#FFCC02'],
    'mesh-3': ['#A8EDEA','#FED6E3'],
    'mesh-4': ['#6C63FF','#A8FF78'],
    'mesh-5': ['#FF6B6B','#FFE66D'],
    'mesh-6': ['#4FACFE','#00F2FE'],
  }

  const TABS: { id: Tab; label: string; icon: React.ReactNode }[] = [
    { id: 'ai',         label: 'AI & Search',  icon: <Zap size={15} /> },
    { id: 'appearance', label: 'Appearance',   icon: <Palette size={15} /> },
    { id: 'privacy',    label: 'Privacy',      icon: <Shield size={15} /> },
    { id: 'about',      label: 'About',        icon: <Info size={15} /> },
  ]

  return (
    <div className="settings-root">
      <div className="settings-sidebar glass">
        <div className="settings-logo">
          <div className="logo-icon">◆</div>
          <span className="logo-text">AURA</span>
        </div>
        <nav className="settings-nav">
          {TABS.map((t) => (
            <button
              key={t.id}
              className={`nav-item ${activeTab === t.id ? 'active' : ''}`}
              onClick={() => setActiveTab(t.id)}
            >
              {t.icon}
              {t.label}
            </button>
          ))}
        </nav>
      </div>

      <div className="settings-content">
        {activeTab === 'ai' && (
          <motion.div
            key="ai"
            initial={{ opacity: 0, x: 10 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.2 }}
          >
            <h1 className="settings-title">AI & Semantic Search</h1>
            <p className="settings-desc">
              AURA uses <a href="https://openrouter.ai" target="_blank" rel="noreferrer">OpenRouter</a> for
              cloud-based semantic search. Your key is stored locally using OS-level encryption — never sent to
              any AURA server.
            </p>

            <div className="settings-card glass-subtle">
              <label className="field-label">OpenRouter API Key</label>
              <div className="field-row">
                <input
                  type={apiKeyMasked ? 'password' : 'text'}
                  className="field-input"
                  placeholder={hasKey ? '••••••••••••••••  (saved)' : 'sk-or-v1-...'}
                  value={apiKey}
                  onChange={(e) => setApiKey(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && saveApiKey()}
                />
                <button className="icon-btn" onClick={() => setApiKeyMasked((m) => !m)}>
                  {apiKeyMasked ? '👁' : '🙈'}
                </button>
                <button className="primary-btn" onClick={saveApiKey}>
                  {saved ? '✓ Saved' : 'Save'}
                </button>
              </div>
              {hasKey && (
                <p className="field-hint success">✓ API key saved. Semantic search is active.</p>
              )}
              {!hasKey && (
                <p className="field-hint">
                  Get your key at <a href="https://openrouter.ai/keys" target="_blank" rel="noreferrer">openrouter.ai/keys</a>.
                  Free tier available.
                </p>
              )}
            </div>

            <div className="settings-card glass-subtle">
              <label className="field-label">Embedding Model</label>
              <select className="field-select" defaultValue="openai/text-embedding-3-small">
                <option value="openai/text-embedding-3-small">openai/text-embedding-3-small (recommended)</option>
                <option value="openai/text-embedding-3-large">openai/text-embedding-3-large (higher quality)</option>
              </select>
            </div>
          </motion.div>
        )}

        {activeTab === 'appearance' && (
          <motion.div
            key="appearance"
            initial={{ opacity: 0, x: 10 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.2 }}
          >
            <h1 className="settings-title">Appearance</h1>

            <div className="settings-card glass-subtle">
              <label className="field-label">Theme</label>
              <div className="theme-grid">
                {(['dark', 'light', 'system'] as const).map((t) => (
                  <button
                    key={t}
                    className={`theme-btn ${theme === t ? 'active' : ''}`}
                    onClick={() => {
                      setTheme(t)
                      window.aura.settings.set('theme', t)
                    }}
                  >
                    {t === 'dark' ? '🌙' : t === 'light' ? '☀️' : '⚙️'}
                    <span>{t.charAt(0).toUpperCase() + t.slice(1)}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="settings-card glass-subtle">
              <label className="field-label">Wallpaper</label>
              <div className="wallpaper-grid">
                {WALLPAPERS.map((w) => (
                  <button
                    key={w}
                    className={`wallpaper-btn ${wallpaper === w ? 'active' : ''}`}
                    onClick={() => {
                      setWallpaper(w)
                      window.aura.settings.set('wallpaper', w)
                    }}
                    style={{
                      background: `linear-gradient(135deg, ${WALLPAPER_COLORS[w][0]}, ${WALLPAPER_COLORS[w][1]})`
                    }}
                  />
                ))}
              </div>
            </div>
          </motion.div>
        )}

        {activeTab === 'privacy' && (
          <motion.div
            key="privacy"
            initial={{ opacity: 0, x: 10 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.2 }}
          >
            <h1 className="settings-title">Privacy</h1>

            <div className="settings-card glass-subtle">
              <label className="field-label">History</label>
              <p className="field-hint" style={{ marginBottom: 12 }}>
                AURA stores history locally in SQLite. It is never synced or shared.
              </p>
              <button
                className="danger-btn"
                onClick={() => {
                  if (confirm('Clear all browsing history?')) {
                    window.aura.history.clear()
                  }
                }}
              >
                <History size={14} /> Clear History
              </button>
            </div>

            <div className="settings-card glass-subtle">
              <label className="field-label">Telemetry</label>
              <p className="field-hint">AURA sends <strong>zero analytics</strong>. No crash reports, no usage data, no telemetry.</p>
            </div>
          </motion.div>
        )}

        {activeTab === 'about' && (
          <motion.div
            key="about"
            initial={{ opacity: 0, x: 10 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.2 }}
          >
            <h1 className="settings-title">About AURA</h1>
            <div className="about-hero">
              <div className="about-logo">◆</div>
              <h2>AURA Browser</h2>
              <p className="about-tagline">A browser that disappears until you need it.</p>
              <p className="about-version">Version 1.0.0 · Built on Electron + Chromium</p>
            </div>
            <div className="settings-card glass-subtle">
              <p className="field-hint">
                AURA is built with Electron, React, TypeScript, and Framer Motion.
                Semantic search powered by OpenRouter. Storage by better-sqlite3.
                <br /><br />
                Designed by Adarsh Jagannath.
              </p>
            </div>
          </motion.div>
        )}
      </div>
    </div>
  )
}
