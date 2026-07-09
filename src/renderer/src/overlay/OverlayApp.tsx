import { useEffect, useState } from 'react'
import { useUiStore } from '../stores/uiStore'
import { useIpcBootstrap } from '../hooks/useIpc'
import { RadialWheel } from './RadialWheel'
import { CommandBar } from './CommandBar'
import './overlay.css'

export default function OverlayApp() {
  useIpcBootstrap()

  const setWheelOpen = useUiStore((s) => s.setWheelOpen)
  const setCommandBarOpen = useUiStore((s) => s.setCommandBarOpen)
  const setCursorPos = useUiStore((s) => s.setCursorPos)
  const commandBarOpen = useUiStore((s) => s.commandBarOpen)
  const wheelOpen = useUiStore((s) => s.wheelOpen)
  const [capture, setCapture] = useState(false)


  // Pointer capture mode toggled from main when wheel/command bar opens
  useEffect(() => {
    const unsub = window.aura.overlay.onPointerEvents((active) => setCapture(active))
    return () => { unsub() }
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
      window.aura.overlay.setCaptureMode(true)
      setWheelOpen(true, pos)
      setCapture(true)
    })
    const unsubClose = window.aura.overlay.onWheelClose(() => {
      if (!commandBarOpen) {
        window.aura.overlay.setCaptureMode(false)
        setCapture(false)
      }
      setWheelOpen(false)
    })
    return () => { unsubOpen(); unsubClose() }
  }, [setWheelOpen, commandBarOpen])

  // Global mousemove — cursor tracking for radial wheel hit-testing
  useEffect(() => {
    const onMouseMove = (e: MouseEvent) => {
      setCursorPos({ x: e.clientX, y: e.clientY })
    }

    window.addEventListener('mousemove', onMouseMove)
    return () => window.removeEventListener('mousemove', onMouseMove)
  }, [setCursorPos])

  return (
    <div className={`overlay-root${capture ? ' capture' : ''}`}>
      <RadialWheel />
      <CommandBar />
    </div>
  )
}
