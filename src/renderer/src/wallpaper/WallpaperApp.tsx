import { useEffect, useRef } from 'react'

const MESH_COLORS = [
  ['#7AA2FF', '#B47AFF', '#F7C6FF'],
  ['#FFB347', '#FF6B6B', '#FFCC02'],
  ['#A8EDEA', '#FED6E3', '#96E6A1'],
  ['#6C63FF', '#A8FF78', '#78FFD6'],
  ['#FF6B6B', '#FFE66D', '#FF8E53'],
  ['#4FACFE', '#00F2FE', '#A18CD1'],
]

export default function WallpaperApp() {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const frameRef = useRef(0)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return

    const ctx = canvas.getContext('2d')!
    let w = canvas.width = window.innerWidth
    let h = canvas.height = window.innerHeight

    const onResize = () => {
      w = canvas.width = window.innerWidth
      h = canvas.height = window.innerHeight
    }
    window.addEventListener('resize', onResize)

    // Pick color set (could be driven by settings later)
    const colors = MESH_COLORS[0]

    // Orbs
    const orbs = colors.map((color, i) => ({
      x: (i + 1) * w / (colors.length + 1),
      y: h / 2,
      vx: (Math.random() - 0.5) * 0.3,
      vy: (Math.random() - 0.5) * 0.3,
      r: Math.min(w, h) * 0.55,
      color,
    }))

    let t = 0
    const animate = () => {
      t += 0.003

      // Deep dark background
      ctx.fillStyle = '#0B0D12'
      ctx.fillRect(0, 0, w, h)

      // Animate orbs with Lissajous-like drift
      orbs.forEach((orb, i) => {
        orb.x = (w / 2) + Math.sin(t * 0.7 + i * 2.09) * (w * 0.28)
        orb.y = (h / 2) + Math.cos(t * 0.5 + i * 2.09) * (h * 0.22)
      })

      // Draw soft radial gradients for each orb
      ctx.globalCompositeOperation = 'screen'
      for (const orb of orbs) {
        const gradient = ctx.createRadialGradient(orb.x, orb.y, 0, orb.x, orb.y, orb.r)
        gradient.addColorStop(0, orb.color + '22')
        gradient.addColorStop(0.4, orb.color + '14')
        gradient.addColorStop(1, orb.color + '00')
        ctx.fillStyle = gradient
        ctx.fillRect(0, 0, w, h)
      }
      ctx.globalCompositeOperation = 'source-over'

      // Subtle noise overlay (low-opacity grain)
      // (skipped for performance — canvas noise is CPU intensive)

      frameRef.current = requestAnimationFrame(animate)
    }

    frameRef.current = requestAnimationFrame(animate)
    return () => {
      cancelAnimationFrame(frameRef.current)
      window.removeEventListener('resize', onResize)
    }
  }, [])

  return (
    <canvas
      ref={canvasRef}
      style={{
        position: 'fixed',
        inset: 0,
        width: '100vw',
        height: '100vh',
        display: 'block',
      }}
    />
  )
}
