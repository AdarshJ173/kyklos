import { useEffect, useState } from 'react'
import { useUiStore } from '../stores/uiStore'
import { useIpcBootstrap } from '../hooks/useIpc'
import { RadialWheel } from './RadialWheel'
import { CommandBar } from './CommandBar'
import { HoverHint } from './HoverHint'
import './overlay.css'

export default function OverlayApp() {
  useIpcBootstrap()

  const setWheelOpen = useUiStore((s) => s.setWheelOpen)
  const setCommandBarOpen = useUiStore((s) => s.setCommandBarOpen)
  const commandBarOpen = useUiStore((s) => s.commandBarOpen)
  const wheelOpen = useUiStore((s) => s.wheelOpen)
  const [capture, setCapture] = useState(false)

  // Pointer capture mode toggled from main when wheel/command bar opens
  useEffect(() => {
    const unsub = window.aura.overlay.onPointerEvents((active) => setCapture(active))
    return () => {
      unsub()
    }
  }, [])

  // Subscribe to command bar open/close
  useEffect(() => {
    const unsubOpen = window.aura.overlay.onCommandBarOpen(() => {
      window.aura.overlay.setCaptureMode(true)
      setCommandBarOpen(true)
      setCapture(true)
    })
    const unsubClose = window.aura.overlay.onCommandBarClose(() => {
      if (!wheelOpen) {
        window.aura.overlay.setCaptureMode(false)
        setCapture(false)
      }
      setCommandBarOpen(false)
    })
    return () => {
      unsubOpen()
      unsubClose()
    }
  }, [setCommandBarOpen, wheelOpen])

  // Subscribe to wheel open/close
  useEffect(() => {
    const unsubOpen = window.aura.overlay.onWheelOpen((pos) => {
      setWheelOpen(true, pos)
      setCapture(true)
    })
    const unsubClose = window.aura.overlay.onWheelClose(() => {
      if (!commandBarOpen) setCapture(false)
      setWheelOpen(false)
    })
    return () => {
      unsubOpen()
      unsubClose()
    }
  }, [setWheelOpen, commandBarOpen])

  return (
    <div className={`overlay-root${capture ? ' capture' : ''}`}>
      <HoverHint />
      <RadialWheel />
      <CommandBar />
    </div>
  )
}
