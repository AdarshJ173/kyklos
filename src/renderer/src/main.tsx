// Default renderer entry (used by electron-vite dev server for the primary window)
// In AURA's multi-view architecture this file is not directly loaded in production.
// All views are loaded via their own HTML entry points:
//   chrome.html → src/chrome/main.tsx
//   overlay.html → src/overlay/main.tsx
//   newtab.html → src/newtab/main.tsx
//   settings.html → src/settings/main.tsx
//   wallpaper.html → src/wallpaper/main.tsx
//
// This file exists only so electron-vite's dev server doesn't error on /src/main.tsx.
export {}
