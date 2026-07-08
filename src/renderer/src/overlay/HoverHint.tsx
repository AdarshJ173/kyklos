import { useCallback } from 'react'
import { useHoverEdge } from '../hooks/useHoverEdge'
import { HOVER_ZONE_PX } from '../../../shared/constants'

export function HoverHint() {
  const onEnter = useCallback(() => {
    window.aura.chrome.reveal()
  }, [])

  const onLeave = useCallback(() => {
    window.aura.chrome.hide()
  }, [])

  useHoverEdge(HOVER_ZONE_PX, onEnter, onLeave)

  // Invisible strip — just exists to capture mouse events at top
  return (
    <div
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        height: `${HOVER_ZONE_PX}px`,
        zIndex: 1,
        pointerEvents: 'auto',
        // Debug: uncomment to see the zone
        // background: 'rgba(255,0,0,0.2)',
      }}
    />
  )
}
