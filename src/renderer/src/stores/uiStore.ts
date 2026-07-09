import { create } from 'zustand'
import type { ChromeState } from '../../../shared/models'

interface UiStore {
  // Chrome bar
  chromeVisible: boolean
  chromeState: ChromeState
  setChromeVisible: (v: boolean) => void
  setChromeState: (s: ChromeState) => void

  // Wheel
  wheelOpen: boolean
  wheelPos: { x: number; y: number }      // anchor — where wheel opened
  cursorPos: { x: number; y: number }     // live — current mouse position
  setWheelOpen: (open: boolean, pos?: { x: number; y: number }) => void
  setCursorPos: (pos: { x: number; y: number }) => void

  // Command bar
  commandBarOpen: boolean
  setCommandBarOpen: (open: boolean) => void
}

export const useUiStore = create<UiStore>((set) => ({
  chromeVisible: false,
  chromeState: { url: '', title: '', loading: false, canGoBack: false, canGoForward: false },
  setChromeVisible: (v) => set({ chromeVisible: v }),
  setChromeState: (s) => set({ chromeState: s }),

  wheelOpen: false,
  wheelPos: { x: 0, y: 0 },
  cursorPos: { x: 0, y: 0 },
  setWheelOpen: (open, pos) => set({ wheelOpen: open, ...(pos ? { wheelPos: pos } : {}) }),
  setCursorPos: (pos) => set({ cursorPos: pos }),

  commandBarOpen: false,
  setCommandBarOpen: (open) => set({ commandBarOpen: open })
}))
