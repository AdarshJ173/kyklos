import { useEffect, useRef } from 'react'

interface HoldGestureState {
  // Handled via IPC push from main — no local state needed
}

/**
 * Subscribes to wheel:open/close IPC pushes.
 * Actual state is managed in useUiStore via OverlayApp subscriptions.
 * This hook just registers the cursor position tracker.
 */
export function useHoldGesture(): void {
  const activeRef = useRef(false)

  useEffect(() => {
    const unsubOpen = window.aura.overlay.onWheelOpen(() => {
      activeRef.current = true
    })

    const unsubClose = window.aura.overlay.onWheelClose(() => {
      activeRef.current = false
    })

    return () => {
      unsubOpen()
      unsubClose()
    }
  }, [])
}
