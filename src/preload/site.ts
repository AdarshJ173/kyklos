// Minimal preload injected into every web tab (sandboxed sites)
// MUST NOT expose any Electron or Node APIs to untrusted web content.
// Only safe, minimal additions for future content-script use.

// No-op: tabs run in full sandbox with contextIsolation:true
// This file intentionally left minimal.
export {}
