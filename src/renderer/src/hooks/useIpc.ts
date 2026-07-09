import { useEffect } from 'react'
import { useTabsStore } from '../stores/tabsStore'
import { useUiStore } from '../stores/uiStore'

declare global {
  interface Window {
    kyklos: import('../../../preload/index').KyklosAPI
    aura: import('../../../preload/index').KyklosAPI
  }
}

/** Bootstrap IPC listeners — call once at app root */
export function useIpcBootstrap(): void {
  const setTabs = useTabsStore((s) => s.setTabs)
  const setChromeState = useUiStore((s) => s.setChromeState)

  useEffect(() => {
    // Fetch initial state
    window.aura.tabs.snapshot().then((state) => {
      setTabs(state.tabs, state.activeId)
    })

    // Subscribe to tab state pushes
    const unsubTabs = window.aura.tabs.onState((state) => {
      setTabs(state.tabs, state.activeId)
    })

    // Subscribe to chrome state pushes
    const unsubChrome = window.aura.chrome.onState((state) => {
      setChromeState(state)
    })

    // Apply theme on startup
    window.aura.settings.get().then((s) => {
      document.documentElement.setAttribute('data-theme', s.theme || 'dark')
    }).catch(() => {})

    // Subscribe to settings updates (e.g. live theme changes)
    let unsubSettings = () => {}
    if (window.aura?.settings?.onSettingsUpdated) {
      unsubSettings = window.aura.settings.onSettingsUpdated((data) => {
        if (data.key === 'theme') {
          document.documentElement.setAttribute('data-theme', data.value as string)
        }
      })
    }

    return () => {
      unsubTabs()
      unsubChrome()
      unsubSettings()
    }
  }, [setTabs, setChromeState])
}
