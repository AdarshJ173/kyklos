import { useEffect, useState } from 'react'

// Wallpaper preset definitions — each has 3 blob colors and background
const WALLPAPERS: Record<string, {
  bg: string
  blobs: [string, string, string]
}> = {
  'mesh-1': {
    bg: '#0B0D12',
    blobs: ['rgba(122, 162, 255, 0.5)', 'rgba(247, 198, 255, 0.4)', 'rgba(60, 80, 200, 0.35)']
  },
  'mesh-2': {
    bg: '#120A00',
    blobs: ['rgba(255, 179, 71, 0.5)', 'rgba(255, 204, 2, 0.4)', 'rgba(220, 80, 20, 0.35)']
  },
  'mesh-3': {
    bg: '#001114',
    blobs: ['rgba(168, 237, 234, 0.5)', 'rgba(254, 214, 227, 0.4)', 'rgba(60, 160, 180, 0.35)']
  },
  'mesh-4': {
    bg: '#07001A',
    blobs: ['rgba(108, 99, 255, 0.5)', 'rgba(168, 255, 120, 0.4)', 'rgba(200, 100, 255, 0.35)']
  },
  'mesh-5': {
    bg: '#1A0000',
    blobs: ['rgba(255, 107, 107, 0.5)', 'rgba(255, 230, 109, 0.4)', 'rgba(255, 60, 60, 0.35)']
  },
  'mesh-6': {
    bg: '#000E1A',
    blobs: ['rgba(79, 172, 254, 0.5)', 'rgba(0, 242, 254, 0.4)', 'rgba(40, 120, 255, 0.35)']
  }
}

export default function WallpaperApp() {
  const [preset, setPreset] = useState('mesh-1')

  // Load saved wallpaper from settings on mount
  useEffect(() => {
    if (!window.aura) return
    window.aura.settings.get().then((s) => {
      if (s.wallpaper && WALLPAPERS[s.wallpaper as string]) {
        setPreset(s.wallpaper as string)
      }
    }).catch(() => {})

    // Listen for live wallpaper changes from settings
    const unsub = window.aura.settings.onWallpaperChanged((w) => {
      if (WALLPAPERS[w]) setPreset(w)
    })
    return () => { unsub() }
  }, [])

  const config = WALLPAPERS[preset] ?? WALLPAPERS['mesh-1']

  return (
    <div className="wallpaper-root" style={{ background: config.bg }}>
      <div
        className="blob blob-1"
        style={{ background: config.blobs[0] }}
      />
      <div
        className="blob blob-2"
        style={{ background: config.blobs[1] }}
      />
      <div
        className="blob blob-3"
        style={{ background: config.blobs[2] }}
      />

      <style>{`
        .wallpaper-root {
          width: 100vw;
          height: 100vh;
          overflow: hidden;
          position: relative;
        }

        .blob {
          position: absolute;
          border-radius: 50%;
          filter: blur(80px);
          will-change: transform, border-radius;
          opacity: 0.85;
        }

        .blob-1 {
          width: 55vw;
          height: 55vw;
          top: -10%;
          left: -10%;
          animation: blob1 18s ease-in-out infinite alternate;
        }
        .blob-2 {
          width: 45vw;
          height: 45vw;
          bottom: -8%;
          right: -8%;
          animation: blob2 22s ease-in-out infinite alternate;
        }
        .blob-3 {
          width: 35vw;
          height: 35vw;
          top: 30%;
          left: 35%;
          animation: blob3 26s ease-in-out infinite alternate;
        }

        @keyframes blob1 {
          0%   { transform: translate(0, 0)    scale(1);    border-radius: 60% 40% 30% 70% / 60% 30% 70% 40%; }
          33%  { transform: translate(4%, 6%)  scale(1.05); border-radius: 50% 50% 60% 40% / 40% 60% 40% 60%; }
          66%  { transform: translate(-3%, 4%) scale(0.95); border-radius: 70% 30% 40% 60% / 50% 70% 30% 50%; }
          100% { transform: translate(6%, -4%) scale(1.08); border-radius: 40% 60% 70% 30% / 70% 40% 60% 30%; }
        }
        @keyframes blob2 {
          0%   { transform: translate(0, 0)     scale(1);    border-radius: 40% 60% 50% 50% / 50% 40% 60% 50%; }
          33%  { transform: translate(-5%, -4%) scale(1.06); border-radius: 60% 40% 40% 60% / 60% 50% 50% 40%; }
          66%  { transform: translate(4%, -6%)  scale(0.94); border-radius: 50% 50% 60% 40% / 40% 60% 40% 60%; }
          100% { transform: translate(-3%, 5%)  scale(1.04); border-radius: 30% 70% 30% 70% / 60% 40% 60% 40%; }
        }
        @keyframes blob3 {
          0%   { transform: translate(0, 0)    scale(1);    border-radius: 50% 50% 50% 50%; }
          25%  { transform: translate(-6%, 4%) scale(1.07); border-radius: 60% 40% 70% 30%; }
          50%  { transform: translate(5%, -3%) scale(0.93); border-radius: 40% 60% 30% 70%; }
          75%  { transform: translate(-4%, -5%)scale(1.05); border-radius: 70% 30% 60% 40%; }
          100% { transform: translate(3%, 6%)  scale(0.97); border-radius: 30% 70% 40% 60%; }
        }
      `}</style>
    </div>
  )
}
