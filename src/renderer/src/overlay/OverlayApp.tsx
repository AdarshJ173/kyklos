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

  // Listen for pointer-events toggle from main process
  useEffect(() => {
    const handler = (_: unknown, active: boolean) => setCapture(active)
    // @ts-ignore — ipcRenderer available via window.aura bridge sends
    // We use a direct IPC approach here via an event bus
    const { ipcRenderer } = window as any
    if (ipcRenderer) {
      ipcRenderer.on('overlay:pointerEvents', handler)
      return () => ipcRenderer.removeListener('overlay:pointerEvents', handler)
    }
    // Fallback: listen to custom DOM events dispatched by the aura bridge
    const domHandler = (e: Event) => setCapture((e as CustomEvent).detail)
    window.addEventListener('overlay:pointerEvents', domHandler)
    return () => window.removeEventListener('overlay:pointerEvents', domHandler)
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
    return () => { unsubOpen(); unsubClose() }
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
    return () => { unsubOpen(); unsubClose() }
  }, [setWheelOpen, commandBarOpen])

  return (
    <div className={`overlay-root${capture ? ' capture' : ''}`}>
      <HoverHint />
      <RadialWheel />
      <CommandBar />
    </div>
  )
}
