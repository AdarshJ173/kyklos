import { useEffect } from 'react'

/**
 * Fires onEnter/onLeave when cursor crosses top threshold pixels.
 * Used by HoverHint to trigger chrome reveal.
 */
export function useHoverEdge(
  threshold: number,
  onEnter: () => void,
  onLeave: () => void,
): void {
  useEffect(() => {
    let inZone = false

    const onMove = (e: MouseEvent) => {
      const shouldBeIn = e.clientY < threshold
      if (shouldBeIn && !inZone) {
        inZone = true
        onEnter()
      } else if (!shouldBeIn && inZone) {
        inZone = false
        onLeave()
      }
    }

    window.addEventListener('mousemove', onMove, { passive: true })
    return () => window.removeEventListener('mousemove', onMove)
  }, [threshold, onEnter, onLeave])
}
