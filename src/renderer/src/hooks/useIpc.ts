import { useEffect } from 'react'
import { useTabsStore } from '../stores/tabsStore'
import { useUiStore } from '../stores/uiStore'

declare global {
  interface Window {
    aura: import('../../../preload/index').AuraAPI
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

    return () => {
      unsubTabs()
      unsubChrome()
    }
  }, [setTabs, setChromeState])
}
