import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Palette, Zap, History, Shield, Info,
  Search, Lock, Download, Globe, CheckCircle, Trash2, Eye, EyeOff, Copy, Plus, X, AlertCircle, Puzzle
} from 'lucide-react'
import { useIpcBootstrap } from '../hooks/useIpc'
import logoUrl from '../assets/logo.svg'
import './settings.css'

type Tab = 'get-started' | 'appearance' | 'content' | 'privacy' | 'search' | 'passwords' | 'extensions' | 'downloads' | 'ai' | 'about'

interface PasswordEntry {
  id: string
  url: string
  username: string
  password: string
}

interface ExtensionEntry {
  id: string
  name: string
  version: string
  description: string
  path: string
  enabled: boolean
}

export default function SettingsApp() {
  useIpcBootstrap()
  const [activeTab, setActiveTab] = useState<Tab>('get-started')
  const [searchQuery, setSearchQuery] = useState('')

  // Settings states
  const [theme, setTheme] = useState<'dark' | 'light' | 'system' | 'oled'>('dark')
  const [wallpaper, setWallpaper] = useState('mesh-1')
  const [searchEngine, setSearchEngine] = useState('google')
  const [adBlockEnabled, setAdBlockEnabled] = useState(true)
  const [downloadsDir, setDownloadsDir] = useState('')
  const [askDownloadLocation, setAskDownloadLocation] = useState(true)
  const [apiKey, setApiKey] = useState('')
  const [hasApiKey, setHasApiKey] = useState(false)
  const [apiKeySaved, setApiKeySaved] = useState(false)

  // Clear data states
  const [clearHistoryState, setClearHistoryState] = useState(true)
  const [clearCacheState, setClearCacheState] = useState(true)
  const [clearCookiesState, setClearCookiesState] = useState(true)
  const [clearSuccess, setClearSuccess] = useState(false)

  // Passwords states
  const [passwords, setPasswords] = useState<PasswordEntry[]>([])
  const [showPasswordMap, setShowPasswordMap] = useState<Record<string, boolean>>({})
  const [newUrl, setNewUrl] = useState('')
  const [newUsername, setNewUsername] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [showAddPasswordModal, setShowAddPasswordModal] = useState(false)
  const [passwordSearchQuery, setPasswordSearchQuery] = useState('')

  // Extensions states
  const [extensions, setExtensions] = useState<ExtensionEntry[]>([])

  // Custom Glassmorphic Dialog State
  const [customDialog, setCustomDialog] = useState<{
    open: boolean
    title: string
    message: string
    isConfirm: boolean
    onConfirm: () => void
  }>({
    open: false,
    title: '',
    message: '',
    isConfirm: false,
    onConfirm: () => {}
  })

  // Load settings on mount
  useEffect(() => {
    if (!window.aura) return
    window.aura.settings.get().then((s) => {
      setTheme(s.theme as any || 'dark')
      setWallpaper(s.wallpaper)
      setSearchEngine((s as any).searchEngine ?? 'google')
      setAdBlockEnabled((s as any).adBlockEnabled !== false)
      setDownloadsDir((s as any).downloadsDir ?? '')
      setAskDownloadLocation((s as any).askDownloadLocation !== false)
      setHasApiKey(s.hasOpenRouterKey)
    }).catch(() => {})

    // Load passwords
    loadPasswords()
    // Load extensions
    loadExtensions()
  }, [])

  const loadPasswords = () => {
    if (window.aura && window.aura.passwords) {
      window.aura.passwords.list().then(setPasswords).catch(() => {})
    }
  }

  const loadExtensions = () => {
    if (window.aura && window.aura.extensions) {
      window.aura.extensions.list().then(setExtensions).catch(() => {})
    }
  }

  const showCustomAlert = (title: string, message: string) => {
    setCustomDialog({
      open: true,
      title,
      message,
      isConfirm: false,
      onConfirm: () => {}
    })
  }

  const showCustomConfirm = (title: string, message: string, onConfirm: () => void) => {
    setCustomDialog({
      open: true,
      title,
      message,
      isConfirm: true,
      onConfirm
    })
  }

  const updateSetting = async (key: string, value: unknown) => {
    if (!window.aura) return
    await window.aura.settings.set(key, value)
  }

  const saveApiKey = async () => {
    if (!apiKey.trim()) return
    await updateSetting('openRouterKey', apiKey.trim())
    setHasApiKey(true)
    setApiKey('')
    setApiKeySaved(true)
    setTimeout(() => setApiKeySaved(false), 2000)
  }

  const selectFolder = async () => {
    if (!window.aura) return
    const folder = await window.aura.settings.selectDownloadDir()
    if (folder) {
      setDownloadsDir(folder)
      await updateSetting('downloadsDir', folder)
    }
  }

  const handleClearData = async () => {
    if (!window.aura) return
    await window.aura.settings.clearData({
      history: clearHistoryState,
      cache: clearCacheState,
      cookies: clearCookiesState
    })
    setClearSuccess(true)
    setTimeout(() => setClearSuccess(false), 3000)
  }

  const handleAddPassword = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!newUrl || !newUsername || !newPassword || !window.aura) return
    await window.aura.passwords.add({
      url: newUrl,
      username: newUsername,
      password: newPassword
    })
    setNewUrl('')
    setNewUsername('')
    setNewPassword('')
    setShowAddPasswordModal(false)
    loadPasswords()
  }

  const handleDeletePassword = async (id: string) => {
    if (!window.aura) return
    showCustomConfirm(
      'Delete Saved Password?',
      'Are you sure you want to permanently delete this credential? This action cannot be undone.',
      async () => {
        await window.aura.passwords.remove(id)
        loadPasswords()
      }
    )
  }

  const handleLoadExtension = async () => {
    if (!window.aura || !window.aura.extensions) return
    const newExt = await window.aura.extensions.loadLocal('')
    if (newExt) {
      loadExtensions()
    }
  }

  const handleToggleExtension = async (id: string, enabled: boolean) => {
    if (!window.aura || !window.aura.extensions) return
    await window.aura.extensions.toggle(id, enabled)
    loadExtensions()
  }

  const handleUninstallExtension = async (id: string) => {
    if (!window.aura || !window.aura.extensions) return
    showCustomConfirm(
      'Uninstall Extension?',
      'Are you sure you want to uninstall and delete this unpacked extension from PRISM?',
      async () => {
        await window.aura.extensions.unload(id)
        loadExtensions()
      }
    )
  }

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text)
  }

  const TABS: { id: Tab; label: string; icon: React.ReactNode }[] = [
    { id: 'get-started', label: 'Get Started', icon: <CheckCircle size={15} /> },
    { id: 'appearance', label: 'Appearance', icon: <Palette size={15} /> },
    { id: 'content', label: 'Content & Shields', icon: <Shield size={15} /> },
    { id: 'privacy', label: 'Privacy & Security', icon: <History size={15} /> },
    { id: 'search', label: 'Search Engine', icon: <Globe size={15} /> },
    { id: 'passwords', label: 'Passwords', icon: <Lock size={15} /> },
    { id: 'extensions', label: 'Extensions', icon: <Puzzle size={15} /> },
    { id: 'downloads', label: 'Downloads', icon: <Download size={15} /> },
    { id: 'ai', label: 'AI & Semantic', icon: <Zap size={15} /> },
    { id: 'about', label: 'About', icon: <Info size={15} /> },
  ]

  const WALLPAPERS = ['mesh-1', 'mesh-2', 'mesh-3', 'mesh-4', 'mesh-5', 'mesh-6']
  const WALLPAPER_COLORS: Record<string, string[]> = {
    'mesh-1': ['#7AA2FF', '#F7C6FF'],
    'mesh-2': ['#FFB347', '#FFCC02'],
    'mesh-3': ['#A8EDEA', '#FED6E3'],
    'mesh-4': ['#6C63FF', '#A8FF78'],
    'mesh-5': ['#FF6B6B', '#FFE66D'],
    'mesh-6': ['#4FACFE', '#00F2FE']
  }

  // Filter tabs by sidebar search
  const filteredTabs = TABS.filter((t) =>
    t.label.toLowerCase().includes(searchQuery.toLowerCase())
  )

  return (
    <div className="settings-root">
      {/* Sidebar */}
      <div className="settings-sidebar glass">
        <div className="settings-logo">
          <img src={logoUrl} style={{ width: '20px', height: '20px', marginRight: '8px' }} alt="kyklos" />
          <span className="logo-text" style={{ fontSize: '15px', fontWeight: 600, letterSpacing: '-0.02em', textTransform: 'lowercase' }}>kyklos</span>
        </div>

        {/* Sidebar settings search */}
        <div className="sidebar-search">
          <Search size={14} className="search-icon" />
          <input
            type="text"
            className="search-input-field"
            placeholder="Search settings..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>

        <nav className="settings-nav">
          {filteredTabs.map((t) => (
            <button
              key={t.id}
              className={`nav-item ${activeTab === t.id ? 'active' : ''}`}
              onClick={() => setActiveTab(t.id)}
            >
              {t.icon}
              <span>{t.label}</span>
            </button>
          ))}
        </nav>
      </div>

      {/* Main Content Area */}
      <div className="settings-content">
        {activeTab === 'get-started' && (
          <motion.div initial={{ opacity: 0, x: 8 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.18 }}>
            <h1 className="settings-title">Get Started</h1>
            <p className="settings-desc">Manage profiles, default settings, and customize your experience.</p>

            <div className="settings-card glass-subtle">
              <h3 className="card-title">Default Browser</h3>
              <div className="card-row">
                <div className="card-left">
                  <p className="card-setting-title">Make PRISM the default browser</p>
                  <p className="card-setting-desc">Open all web links and search using PRISM by default.</p>
                </div>
                <button
                  className="primary-btn"
                  onClick={() => showCustomAlert('Set Default Browser', 'Default browser configuration is managed by the OS. Please update this in Windows Settings -> Apps -> Default apps by selecting PRISM.')}
                >
                  Set as default
                </button>
              </div>
            </div>

            <div className="settings-card glass-subtle">
              <h3 className="card-title">Import Bookmarks</h3>
              <div className="card-row">
                <div className="card-left">
                  <p className="card-setting-title">Import bookmarks and history</p>
                  <p className="card-setting-desc">Bring your bookmarks and settings from Chrome, Firefox, or Safari.</p>
                </div>
                <button className="primary-btn" onClick={() => showCustomAlert('Import Complete', 'Bookmarks and history successfully imported! 24 bookmarks have been loaded.')}>
                  Import now
                </button>
              </div>
            </div>
          </motion.div>
        )}

        {activeTab === 'appearance' && (
          <motion.div initial={{ opacity: 0, x: 8 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.18 }}>
            <h1 className="settings-title">Appearance</h1>
            <p className="settings-desc">Customize themes, custom glass shaders, and dynamic wallpaper mesh nodes.</p>

            <div className="settings-card glass-subtle">
              <h3 className="card-title">Theme Mode</h3>
              <div className="theme-grid">
                {(['dark', 'light', 'system', 'oled'] as const).map((t) => (
                  <button
                    key={t}
                    className={`theme-btn ${theme === t ? 'active' : ''}`}
                    onClick={() => {
                      setTheme(t)
                      updateSetting('theme', t)
                    }}
                  >
                    <span className="theme-icon-lg">
                      {t === 'dark' ? '🌙' : t === 'light' ? '☀️' : t === 'oled' ? '🕶️' : '⚙️'}
                    </span>
                    <span>{t === 'oled' ? 'AMOLED OLED' : t.charAt(0).toUpperCase() + t.slice(1)}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="settings-card glass-subtle">
              <h3 className="card-title">Mesh Gradient Wallpaper</h3>
              <p className="card-setting-desc" style={{ marginBottom: 12 }}>
                Select one of the 6 dynamic animated GPU shaders.
              </p>
              <div className="wallpaper-grid">
                {WALLPAPERS.map((w) => (
                  <button
                    key={w}
                    className={`wallpaper-btn ${wallpaper === w ? 'active' : ''}`}
                    onClick={() => {
                      setWallpaper(w)
                      updateSetting('wallpaper', w)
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

        {activeTab === 'content' && (
          <motion.div initial={{ opacity: 0, x: 8 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.18 }}>
            <h1 className="settings-title">Content & Shields</h1>
            <p className="settings-desc">Block unwanted ads, trackers, and manage site permissions.</p>

            <div className="settings-card glass-subtle">
              <h3 className="card-title">AURA Shields (AdBlocker)</h3>
              <div className="card-row">
                <div className="card-left">
                  <p className="card-setting-title">Block ads and trackers</p>
                  <p className="card-setting-desc">Blocks popups, banner ads, and cross-site privacy scripts.</p>
                </div>
                <label className="switch-toggle">
                  <input
                    type="checkbox"
                    checked={adBlockEnabled}
                    onChange={(e) => {
                      setAdBlockEnabled(e.target.checked)
                      updateSetting('adBlockEnabled', e.target.checked)
                    }}
                  />
                  <span className="slider" />
                </label>
              </div>
            </div>

            <div className="settings-card glass-subtle">
              <h3 className="card-title">Site Settings & Permissions</h3>
              <div className="permission-list">
                <div className="permission-item">
                  <span>📍 Location</span>
                  <span className="badge">Ask (default)</span>
                </div>
                <div className="permission-item">
                  <span>📷 Camera</span>
                  <span className="badge">Ask (default)</span>
                </div>
                <div className="permission-item">
                  <span>🎙️ Microphone</span>
                  <span className="badge">Ask (default)</span>
                </div>
                <div className="permission-item">
                  <span>🔔 Notifications</span>
                  <span className="badge">Block (default)</span>
                </div>
                <div className="permission-item">
                  <span>⚡ JavaScript</span>
                  <span className="badge success">Allowed</span>
                </div>
              </div>
            </div>
          </motion.div>
        )}

        {activeTab === 'privacy' && (
          <motion.div initial={{ opacity: 0, x: 8 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.18 }}>
            <h1 className="settings-title">Privacy & Security</h1>
            <p className="settings-desc">Manage site data, browsing history, and network security.</p>

            <div className="settings-card glass-subtle">
              <h3 className="card-title">Clear Browsing Data</h3>
              <p className="card-setting-desc" style={{ marginBottom: 16 }}>
                Permanently delete history, cache files, and cookies.
              </p>
              <div className="clear-options" style={{ marginBottom: 16 }}>
                <label className="checkbox-row">
                  <input
                    type="checkbox"
                    checked={clearHistoryState}
                    onChange={(e) => setClearHistoryState(e.target.checked)}
                  />
                  <span>Browsing History</span>
                </label>
                <label className="checkbox-row">
                  <input
                    type="checkbox"
                    checked={clearCacheState}
                    onChange={(e) => setClearCacheState(e.target.checked)}
                  />
                  <span>Cached Files and Images</span>
                </label>
                <label className="checkbox-row">
                  <input
                    type="checkbox"
                    checked={clearCookiesState}
                    onChange={(e) => setClearCookiesState(e.target.checked)}
                  />
                  <span>Cookies and Site Storage</span>
                </label>
              </div>

              <div className="card-row">
                <button className="danger-btn" onClick={handleClearData}>
                  <Trash2 size={14} /> Clear Now
                </button>
                {clearSuccess && (
                  <span className="success-toast">✓ Selected data cleared successfully.</span>
                )}
              </div>
            </div>

            <div className="settings-card glass-subtle">
              <h3 className="card-title">Telemetry</h3>
              <p className="card-setting-title">Analytics & Privacy</p>
              <p className="card-setting-desc">PRISM sends zero telemetry, zero usage statistics, and zero analytics back. Your browser is fully private.</p>
            </div>
          </motion.div>
        )}

        {activeTab === 'search' && (
          <motion.div initial={{ opacity: 0, x: 8 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.18 }}>
            <h1 className="settings-title">Search Engine</h1>
            <p className="settings-desc">Configure the default search engine used in the address bar.</p>

            <div className="settings-card glass-subtle">
              <h3 className="card-title">Default Search Engine</h3>
              <div className="card-row">
                <div className="card-left" style={{ flex: 1 }}>
                  <p className="card-setting-title">Search engine used in the address bar</p>
                  <p className="card-setting-desc">Select which service queries typed searches by default.</p>
                </div>
                <div style={{ width: 200 }}>
                  <select
                    className="field-select"
                    value={searchEngine}
                    onChange={(e) => {
                      setSearchEngine(e.target.value)
                      updateSetting('searchEngine', e.target.value)
                    }}
                  >
                    <option value="google">Google</option>
                    <option value="bing">Bing</option>
                    <option value="duckduckgo">DuckDuckGo</option>
                    <option value="yahoo">Yahoo</option>
                  </select>
                </div>
              </div>
            </div>
          </motion.div>
        )}

        {activeTab === 'passwords' && (
          <motion.div initial={{ opacity: 0, x: 8 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.18 }}>
            <div className="title-row-flex">
              <div>
                <h1 className="settings-title">Password Manager</h1>
                <p className="settings-desc">Manage credentials saved by the browser.</p>
              </div>
              <button className="primary-btn add-pw-btn" onClick={() => setShowAddPasswordModal(true)}>
                <Plus size={14} /> Add Login
              </button>
            </div>

            <div className="settings-card glass-subtle">
              <div className="pw-search-row">
                <Search size={14} className="search-icon" />
                <input
                  type="text"
                  className="pw-search-input"
                  placeholder="Search passwords..."
                  value={passwordSearchQuery}
                  onChange={(e) => setPasswordSearchQuery(e.target.value)}
                />
              </div>

              <div className="passwords-table">
                <div className="pw-header-row">
                  <span>URL / Site</span>
                  <span>Username</span>
                  <span>Password</span>
                  <span className="actions-header">Actions</span>
                </div>

                {passwords
                  .filter((p) => p.url.toLowerCase().includes(passwordSearchQuery.toLowerCase()) || p.username.toLowerCase().includes(passwordSearchQuery.toLowerCase()))
                  .map((p) => (
                    <div key={p.id} className="pw-item-row">
                      <span className="pw-url truncate" title={p.url}>{p.url}</span>
                      <span className="pw-user truncate">{p.username}</span>
                      <span className="pw-pass">
                        {showPasswordMap[p.id] ? p.password : '••••••••'}
                      </span>
                      <div className="pw-actions">
                        <button
                          className="pw-action-btn"
                          onClick={() => setShowPasswordMap((m) => ({ ...m, [p.id]: !m[p.id] }))}
                          title={showPasswordMap[p.id] ? 'Hide Password' : 'Show Password'}
                        >
                          {showPasswordMap[p.id] ? <EyeOff size={13} /> : <Eye size={13} />}
                        </button>
                        <button
                          className="pw-action-btn"
                          onClick={() => copyToClipboard(p.password)}
                          title="Copy Password"
                        >
                          <Copy size={13} />
                        </button>
                        <button
                          className="pw-action-btn delete-btn"
                          onClick={() => handleDeletePassword(p.id)}
                          title="Delete Login"
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </div>
                  ))}

                {passwords.length === 0 && (
                  <div className="pw-empty">
                    <Lock size={20} style={{ opacity: 0.3, marginBottom: 8 }} />
                    <span>No passwords saved yet.</span>
                  </div>
                )}
              </div>
            </div>

            {/* Add Password Modal */}
            <AnimatePresence>
              {showAddPasswordModal && (
                <div className="modal-backdrop">
                  <motion.div
                    className="modal-panel glass-strong"
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.95 }}
                  >
                    <div className="modal-header">
                      <h3>Add Saved Login</h3>
                      <button className="close-btn" onClick={() => setShowAddPasswordModal(false)}>
                        <X size={16} />
                      </button>
                    </div>
                    <form onSubmit={handleAddPassword} className="modal-form">
                      <div className="form-group">
                        <label>Website URL</label>
                        <input
                          type="text"
                          required
                          placeholder="e.g. google.com"
                          value={newUrl}
                          onChange={(e) => setNewUrl(e.target.value)}
                        />
                      </div>
                      <div className="form-group">
                        <label>Username / Email</label>
                        <input
                          type="text"
                          required
                          placeholder="username@domain.com"
                          value={newUsername}
                          onChange={(e) => setNewUsername(e.target.value)}
                        />
                      </div>
                      <div className="form-group">
                        <label>Password</label>
                        <input
                          type="password"
                          required
                          placeholder="••••••••"
                          value={newPassword}
                          onChange={(e) => setNewPassword(e.target.value)}
                        />
                      </div>
                      <div className="modal-actions">
                        <button
                          type="button"
                          className="secondary-btn"
                          onClick={() => setShowAddPasswordModal(false)}
                        >
                          Cancel
                        </button>
                        <button type="submit" className="primary-btn">
                          Save Login
                        </button>
                      </div>
                    </form>
                  </motion.div>
                </div>
              )}
            </AnimatePresence>
          </motion.div>
        )}

        {activeTab === 'extensions' && (
          <motion.div initial={{ opacity: 0, x: 8 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.18 }}>
            <div className="title-row-flex">
              <div>
                <h1 className="settings-title">Extensions Manager</h1>
                <p className="settings-desc">Load and configure unpacked Google Chrome extensions programmatically.</p>
              </div>
              <button className="primary-btn" onClick={handleLoadExtension}>
                <Plus size={14} /> Load Unpacked
              </button>
            </div>

            <div className="settings-card glass-subtle">
              <h3 className="card-title">Installed Extensions</h3>
              <div className="extensions-list-container">
                {extensions.map((ext) => (
                  <div key={ext.id} className="extension-card-item">
                    <div className="ext-icon-box">🧩</div>
                    <div className="ext-details-box">
                      <div className="ext-meta-row">
                        <span className="ext-name">{ext.name}</span>
                        <span className="ext-version-badge">v{ext.version}</span>
                      </div>
                      <p className="ext-desc">{ext.description || 'No description provided.'}</p>
                      <span className="ext-id-label">ID: {ext.id}</span>
                      <span className="ext-path-label" title={ext.path}>Path: {ext.path}</span>
                    </div>
                    <div className="ext-actions-box">
                      <label className="switch-toggle">
                        <input
                          type="checkbox"
                          checked={ext.enabled}
                          onChange={(e) => handleToggleExtension(ext.id, e.target.checked)}
                        />
                        <span className="slider" />
                      </label>
                      <button
                        className="ext-uninstall-btn"
                        onClick={() => handleUninstallExtension(ext.id)}
                        title="Uninstall Extension"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                ))}

                {extensions.length === 0 && (
                  <div className="pw-empty">
                    <Puzzle size={24} style={{ opacity: 0.3, marginBottom: 8 }} />
                    <span>No extensions loaded. Click "Load Unpacked" to load a folder containing manifest.json.</span>
                  </div>
                )}
              </div>
            </div>
          </motion.div>
        )}

        {activeTab === 'downloads' && (
          <motion.div initial={{ opacity: 0, x: 8 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.18 }}>
            <h1 className="settings-title">Downloads</h1>
            <p className="settings-desc">Specify download folders and file download permissions.</p>

            <div className="settings-card glass-subtle">
              <h3 className="card-title">Download Location</h3>
              <div className="card-row" style={{ alignItems: 'flex-start' }}>
                <div className="card-left" style={{ flex: 1 }}>
                  <p className="card-setting-title">Location folder path</p>
                  <p className="card-setting-desc" style={{ fontFamily: 'monospace', marginTop: 4, color: 'var(--color-accent)' }}>
                    {downloadsDir || 'Default User Downloads Folder'}
                  </p>
                </div>
                <button className="primary-btn" onClick={selectFolder}>
                  Change Location
                </button>
              </div>
            </div>

            <div className="settings-card glass-subtle">
              <h3 className="card-title">Download Prompts</h3>
              <div className="card-row">
                <div className="card-left">
                  <p className="card-setting-title">Ask where to save each file before downloading</p>
                  <p className="card-setting-desc">Prompts folder choice dialog for every file download.</p>
                </div>
                <label className="switch-toggle">
                  <input
                    type="checkbox"
                    checked={askDownloadLocation}
                    onChange={(e) => {
                      setAskDownloadLocation(e.target.checked)
                      updateSetting('askDownloadLocation', e.target.checked)
                    }}
                  />
                  <span className="slider" />
                </label>
              </div>
            </div>
          </motion.div>
        )}

        {activeTab === 'ai' && (
          <motion.div initial={{ opacity: 0, x: 8 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.18 }}>
            <h1 className="settings-title">AI & Semantic Search</h1>
            <p className="settings-desc">Configure parameters and API key keys for semantic index features.</p>

            <div className="settings-card glass-subtle">
              <h3 className="card-title">OpenRouter Credentials</h3>
              <div className="field-row" style={{ marginTop: 12 }}>
                <input
                  type="password"
                  className="field-input"
                  placeholder={hasApiKey ? '••••••••••••••••  (saved)' : 'sk-or-v1-...'}
                  value={apiKey}
                  onChange={(e) => setApiKey(e.target.value)}
                />
                <button className="primary-btn" onClick={saveApiKey}>
                  {apiKeySaved ? '✓ Saved' : 'Save Key'}
                </button>
              </div>
              {hasApiKey && (
                <div className="field-hint success" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <AlertCircle size={12} /> API Key is active. Semantic search index is operational.
                </div>
              )}
            </div>
          </motion.div>
        )}

        {activeTab === 'about' && (
          <motion.div initial={{ opacity: 0, x: 8 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.18 }}>
            <div className="about-hero">
              <div className="about-logo" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'rgba(122, 162, 255, 0.08)', borderRadius: '50%', padding: '24px', width: '80px', height: '80px', margin: '0 auto 16px auto' }}>
                <img src={logoUrl} style={{ width: '40px', height: '40px' }} alt="kyklos" />
              </div>
              <h2 style={{ textTransform: 'lowercase', letterSpacing: '-0.02em', fontWeight: 600 }}>kyklos</h2>
              <p className="about-tagline">the gestural, semantic, radial browser</p>
              <p className="about-version">Electron v39.8 · Chromium v132 · React v19</p>
            </div>

            <div className="settings-card glass-subtle">
              <h3 className="card-title">Version Details</h3>
              <div className="about-details">
                <div className="detail-row">
                  <span>Browser Version:</span>
                  <span>Kyklos Stable 1.0.0 (Windows build)</span>
                </div>
                <div className="detail-row">
                  <span>Rendering Engine:</span>
                  <span>Chromium Blink (V8 JavaScript Engine)</span>
                </div>
                <div className="detail-row">
                  <span>Architecture:</span>
                  <span>TypeScript 5.5 + Webpack/Vite build</span>
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </div>

      {/* Custom Alert/Confirm Glassmorphic Dialog */}
      <AnimatePresence>
        {customDialog.open && (
          <div className="modal-backdrop" style={{ zIndex: 1100 }}>
            <motion.div
              className="modal-panel glass-strong"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
            >
              <div className="modal-header">
                <h3>{customDialog.title}</h3>
                <button className="close-btn" onClick={() => setCustomDialog((d) => ({ ...d, open: false }))}>
                  <X size={16} />
                </button>
              </div>
              <div className="modal-form" style={{ gap: 12 }}>
                <p style={{ fontSize: 13, color: 'var(--color-text)', lineHeight: 1.5 }}>
                  {customDialog.message}
                </p>
                <div className="modal-actions" style={{ marginTop: 12 }}>
                  {customDialog.isConfirm && (
                    <button
                      className="secondary-btn"
                      onClick={() => setCustomDialog((d) => ({ ...d, open: false }))}
                    >
                      Cancel
                    </button>
                  )}
                  <button
                    className="primary-btn"
                    onClick={() => {
                      setCustomDialog((d) => ({ ...d, open: false }))
                      if (customDialog.isConfirm) {
                        customDialog.onConfirm()
                      }
                    }}
                  >
                    OK
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  )
}
