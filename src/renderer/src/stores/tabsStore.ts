import { create } from 'zustand'
import type { TabModel } from '../../shared/models'

interface TabsStore {
  tabs: TabModel[]
  activeId: string | null
  setTabs: (tabs: TabModel[], activeId: string | null) => void
}

export const useTabsStore = create<TabsStore>((set) => ({
  tabs: [],
  activeId: null,
  setTabs: (tabs, activeId) => set({ tabs, activeId }),
}))
