import { resolve } from 'path'
import { defineConfig, externalizeDepsPlugin } from 'electron-vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  main: {
    plugins: [externalizeDepsPlugin()],
    build: {
      rollupOptions: {
        external: ['mica-electron', 'better-sqlite3']
      }
    },
    resolve: {
      alias: {
        '@shared': resolve('src/shared')
      }
    }
  },
  preload: {
    plugins: [externalizeDepsPlugin()],
    build: {
      rollupOptions: {
        input: {
          index: resolve('src/preload/index.ts'),
          site: resolve('src/preload/site.ts')
        }
      }
    }
  },
  renderer: {
    resolve: {
      alias: {
        '@renderer': resolve('src/renderer/src'),
        '@shared': resolve('src/shared'),
        '@styles': resolve('src/renderer/styles')
      }
    },
    build: {
      rollupOptions: {
        input: {
          // Default electron-vite entry (kept for HMR compatibility)
          index: resolve('src/renderer/index.html'),
          // AURA multi-view entries
          chrome: resolve('src/renderer/chrome.html'),
          overlay: resolve('src/renderer/overlay.html'),
          newtab: resolve('src/renderer/newtab.html'),
          settings: resolve('src/renderer/settings.html'),
          wallpaper: resolve('src/renderer/wallpaper.html')
        }
      }
    },
    plugins: [react()]
  }
})
