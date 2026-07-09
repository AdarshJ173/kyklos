import { openRouter } from './OpenRouterClient'

// Simple LRU cache — embeddings are expensive, cache aggressively
const cache = new Map<string, { vec: Float32Array; ts: number }>()
const MAX_CACHE = 500

function evict(): void {
  if (cache.size <= MAX_CACHE) return
  // Delete oldest entry
  const oldest = [...cache.entries()].sort((a, b) => a[1].ts - b[1].ts)[0]
  if (oldest) cache.delete(oldest[0])
}

export async function embed(text: string): Promise<Float32Array> {
  const key = text.trim().toLowerCase().slice(0, 512)
  const hit = cache.get(key)
  if (hit) return hit.vec

  const vec = await openRouter.embed(text)
  cache.set(key, { vec, ts: Date.now() })
  evict()
  return vec
}

/** Cosine similarity between two Float32Arrays (0..1, higher = more similar) */
export function cosineSim(a: Float32Array, b: Float32Array): number {
  let dot = 0,
    na = 0,
    nb = 0
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i]
    na += a[i] * a[i]
    nb += b[i] * b[i]
  }
  const denom = Math.sqrt(na) * Math.sqrt(nb)
  return denom === 0 ? 0 : dot / denom
}

/** Convert Float32Array to Buffer for SQLite storage */
export function vecToBuffer(v: Float32Array): Buffer {
  return Buffer.from(v.buffer)
}

/** Restore Float32Array from SQLite blob */
export function bufferToVec(b: Buffer): Float32Array {
  return new Float32Array(b.buffer, b.byteOffset, b.byteLength / 4)
}
