import { useEffect } from 'react'

/**
 * Subscribes to wheel:open/close IPC pushes.
 * Actual state is managed in useUiStore via OverlayApp subscriptions.
 * This hook just registers the cursor position tracker.
 */
export function useHoldGesture(): void {
  useEffect(() => {
    const unsubOpen = window.aura.overlay.onWheelOpen(() => {
      // Wheel opened
    })

    const unsubClose = window.aura.overlay.onWheelClose(() => {
      // Wheel closed
    })

    return () => {
      unsubOpen()
      unsubClose()
    }
  }, [])
}
