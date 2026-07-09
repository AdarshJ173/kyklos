import { ElectronAPI } from '@electron-toolkit/preload'
import { AuraAPI } from './index'

declare global {
  interface Window {
    electron: ElectronAPI
    api: unknown
    aura: AuraAPI
  }
}
