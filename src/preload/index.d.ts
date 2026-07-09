import { ElectronAPI } from '@electron-toolkit/preload'
import { KyklosAPI } from './index'

declare global {
  interface Window {
    electron: ElectronAPI
    api: unknown
    aura: KyklosAPI
    kyklos: KyklosAPI
  }
}
