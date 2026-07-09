declare module 'mica-electron' {
  import type { BaseWindow } from 'electron'

  export function setMica(win: BaseWindow, theme: 'dark' | 'light' | 'auto'): void
}
