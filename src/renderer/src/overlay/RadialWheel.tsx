import { useMemo, useEffect, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useUiStore } from '../stores/uiStore'
import { useTabsStore } from '../stores/tabsStore'
import {
  MAX_WHEEL_TABS,
  WHEEL_R_INNER_0,
  WHEEL_R_INNER_1,
  WHEEL_R_OUTER_0,
  WHEEL_R_OUTER_1,
  WHEEL_DEAD_ZONE
} from '../../../shared/constants'
import type { TabModel } from '../../../shared/models'

const SVG_SIZE = 460
const CX = SVG_SIZE / 2
const CY = SVG_SIZE / 2

const ACTIONS = ['Close', 'Pin', 'Mute', 'Duplicate'] as const
const ACTION_ICONS = ['✕', '📌', '🔇', '⧉'] as const

// ── SVG arc path for an annular sector ──────────────────────
function sectorPath(
  cx: number,
  cy: number,
  r0: number,
  r1: number,
  a0: number,
  a1: number
): string {
  const x0 = cx + r0 * Math.sin(a0),
    y0 = cy - r0 * Math.cos(a0)
  const x1 = cx + r1 * Math.sin(a0),
    y1 = cy - r1 * Math.cos(a0)
  const x2 = cx + r1 * Math.sin(a1),
    y2 = cy - r1 * Math.cos(a1)
  const x3 = cx + r0 * Math.sin(a1),
    y3 = cy - r0 * Math.cos(a1)
  const large = a1 - a0 > Math.PI ? 1 : 0
  return [
    `M ${x0} ${y0}`,
    `L ${x1} ${y1}`,
    `A ${r1} ${r1} 0 ${large} 1 ${x2} ${y2}`,
    `L ${x3} ${y3}`,
    `A ${r0} ${r0} 0 ${large} 0 ${x0} ${y0}`,
    'Z'
  ].join(' ')
}

// ── Label position on arc midpoint ──────────────────────────
function arcMidpoint(cx: number, cy: number, r: number, a0: number, a1: number) {
  const mid = (a0 + a1) / 2
  return {
    x: cx + r * Math.sin(mid),
    y: cy - r * Math.cos(mid)
  }
}

// ── Hit test: given cursor relative to SVG center, return indices ──
function hitTest(
  cursor: { x: number; y: number },
  anchorX: number,
  anchorY: number,
  tabCount: number
): { innerIdx: number | null; outerIdx: number | null } {
  const dx = cursor.x - anchorX
  const dy = cursor.y - anchorY
  const dist = Math.hypot(dx, dy)

  if (dist < WHEEL_DEAD_ZONE) return { innerIdx: null, outerIdx: null }

  let theta = Math.atan2(dy, dx) + Math.PI / 2
  if (theta < 0) theta += Math.PI * 2

  const sliceAngle = (Math.PI * 2) / tabCount

  if (dist >= WHEEL_R_INNER_0 && dist <= WHEEL_R_INNER_1) {
    const idx = Math.floor(theta / sliceAngle) % tabCount
    return { innerIdx: idx, outerIdx: null }
  }

  if (dist >= WHEEL_R_OUTER_0 && dist <= WHEEL_R_OUTER_1) {
    const outerSlice = Math.PI / 2 // 4 actions = 90° each
    const innerIdx = Math.floor(theta / sliceAngle) % tabCount
    const outerIdx = Math.floor(theta / outerSlice) % 4
    return { innerIdx, outerIdx }
  }

  return { innerIdx: null, outerIdx: null }
}

export function RadialWheel() {
  const wheelOpen = useUiStore((s) => s.wheelOpen)
  const setWheelOpen = useUiStore((s) => s.setWheelOpen)
  const wheelPos = useUiStore((s) => s.wheelPos)   // anchor: where wheel opened
  const cursorPos = useUiStore((s) => s.cursorPos) // live: current cursor
  const { tabs: allTabs } = useTabsStore()

  // Limit to MAX_WHEEL_TABS (pinned first, then MRU)
  const tabs: TabModel[] = useMemo(() => {
    const pinned = allTabs.filter((t) => t.pinned)
    const rest = allTabs.filter((t) => !t.pinned)
    return [...pinned, ...rest].slice(0, MAX_WHEEL_TABS)
  }, [allTabs])

  const svgLeft = wheelPos.x - CX
  const svgTop = wheelPos.y - CY

  // Compute hit test using LIVE cursor vs wheel ANCHOR
  const { innerIdx, outerIdx } = useMemo(
    () => hitTest(cursorPos, wheelPos.x, wheelPos.y, Math.max(tabs.length, 1)),
    [cursorPos, wheelPos, tabs.length]
  )

  // Keep a mutable ref so we can read it in the wheel:close handler
  const selectionRef = useRef<{ innerIdx: number | null; outerIdx: number | null }>({
    innerIdx: null,
    outerIdx: null
  })
  selectionRef.current = { innerIdx, outerIdx }
  const tabsRef = useRef(tabs)
  tabsRef.current = tabs

  // On wheel:close — commit the selection before closing
  useEffect(() => {
    const unsub = window.aura.overlay.onWheelClose(() => {
      const { innerIdx: iIdx, outerIdx: oIdx } = selectionRef.current
      const currentTabs = tabsRef.current

      if (iIdx !== null && iIdx < currentTabs.length) {
        const tab = currentTabs[iIdx]
        if (oIdx !== null) {
          // Outer ring: action on the selected tab
          const actions = ['close', 'pin', 'mute', 'duplicate'] as const
          window.aura.tabs.action(tab.id, actions[oIdx])
        } else {
          // Inner ring only: activate the tab
          window.aura.tabs.activate(tab.id)
        }
      }

      // Close the wheel (state)
      setWheelOpen(false)
    })
    return () => { unsub() }
  }, [setWheelOpen])

  const tabCount = Math.max(tabs.length, 1)
  const step = (Math.PI * 2) / tabCount

  return (
    <AnimatePresence>
      {wheelOpen && tabs.length > 0 && (
        <motion.div
          style={{
            position: 'fixed',
            left: svgLeft,
            top: svgTop,
            pointerEvents: 'none',
            zIndex: 999
          }}
          initial={{ opacity: 0, scale: 0.85 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.85 }}
          transition={{ type: 'spring', stiffness: 380, damping: 32 }}
        >
          <svg width={SVG_SIZE} height={SVG_SIZE} overflow="visible">
            <defs>
              <filter id="wheel-blur" x="-20%" y="-20%" width="140%" height="140%">
                <feGaussianBlur stdDeviation="8" />
              </filter>
              <radialGradient id="wheel-glow" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="rgba(122,162,255,0.08)" />
                <stop offset="100%" stopColor="rgba(20,22,30,0)" />
              </radialGradient>
            </defs>

            {/* Blurred glass ring backdrop */}
            <circle
              cx={CX}
              cy={CY}
              r={WHEEL_R_OUTER_1 + 10}
              fill="rgba(20,22,30,0.45)"
              filter="url(#wheel-blur)"
            />
            <circle
              cx={CX}
              cy={CY}
              r={WHEEL_R_OUTER_1}
              fill="url(#wheel-glow)"
              stroke="rgba(255,255,255,0.10)"
              strokeWidth={1}
            />

            {/* Inner ring — one slice per tab */}
            {tabs.map((tab, i) => {
              const a0 = i * step
              const a1 = (i + 1) * step
              const isActive = i === innerIdx
              const mid = arcMidpoint(CX, CY, (WHEEL_R_INNER_0 + WHEEL_R_INNER_1) / 2, a0, a1)
              const labelR = WHEEL_R_INNER_0 + 55

              return (
                <g key={tab.id}>
                  <path
                    d={sectorPath(CX, CY, WHEEL_R_INNER_0, WHEEL_R_INNER_1, a0, a1)}
                    fill={isActive ? 'rgba(122,162,255,0.22)' : 'rgba(255,255,255,0.04)'}
                    stroke={isActive ? 'rgba(122,162,255,0.4)' : 'rgba(255,255,255,0.08)'}
                    strokeWidth={1}
                    style={{ transition: 'fill 80ms ease' }}
                  />
                  {/* Favicon */}
                  {tab.faviconUrl && (
                    <image
                      href={tab.faviconUrl}
                      x={mid.x - 7}
                      y={mid.y - 7}
                      width={14}
                      height={14}
                    />
                  )}
                  {/* Title label */}
                  <text
                    x={arcMidpoint(CX, CY, labelR, a0, a1).x}
                    y={arcMidpoint(CX, CY, labelR, a0, a1).y}
                    textAnchor="middle"
                    dominantBaseline="middle"
                    fill={isActive ? '#E7EAF2' : '#8A93A6'}
                    fontSize={11}
                    fontFamily="Inter, sans-serif"
                    style={{ pointerEvents: 'none', userSelect: 'none' }}
                  >
                    {(tab.title || 'New Tab').slice(0, 12)}…
                  </text>
                </g>
              )
            })}

            {/* Outer ring — 4 action slices, only when hovering inner */}
            {innerIdx !== null &&
              ACTIONS.map((action, j) => {
                const a0 = j * (Math.PI / 2)
                const a1 = (j + 1) * (Math.PI / 2)
                const isActive = j === outerIdx
                const labelPos = arcMidpoint(
                  CX,
                  CY,
                  (WHEEL_R_OUTER_0 + WHEEL_R_OUTER_1) / 2,
                  a0,
                  a1
                )

                return (
                  <g key={action}>
                    <path
                      d={sectorPath(CX, CY, WHEEL_R_OUTER_0, WHEEL_R_OUTER_1, a0, a1)}
                      fill={isActive ? 'rgba(122,162,255,0.18)' : 'rgba(255,255,255,0.03)'}
                      stroke={isActive ? 'rgba(122,162,255,0.35)' : 'rgba(255,255,255,0.06)'}
                      strokeWidth={1}
                      style={{ transition: 'fill 80ms ease' }}
                    />
                    <text
                      x={labelPos.x}
                      y={labelPos.y - 6}
                      textAnchor="middle"
                      dominantBaseline="middle"
                      fill={isActive ? '#E7EAF2' : '#8A93A6'}
                      fontSize={14}
                      style={{ pointerEvents: 'none', userSelect: 'none' }}
                    >
                      {ACTION_ICONS[j]}
                    </text>
                    <text
                      x={labelPos.x}
                      y={labelPos.y + 10}
                      textAnchor="middle"
                      dominantBaseline="middle"
                      fill={isActive ? '#E7EAF2' : '#8A93A6'}
                      fontSize={10}
                      fontFamily="Inter, sans-serif"
                      style={{ pointerEvents: 'none', userSelect: 'none' }}
                    >
                      {action}
                    </text>
                  </g>
                )
              })}

            {/* Center dead-zone indicator */}
            <circle
              cx={CX}
              cy={CY}
              r={WHEEL_DEAD_ZONE}
              fill="rgba(122,162,255,0.05)"
              stroke="rgba(122,162,255,0.15)"
              strokeWidth={1}
            />

            {/* Active tab name in center */}
            {innerIdx !== null && innerIdx < tabs.length && (
              <text
                x={CX}
                y={CY}
                textAnchor="middle"
                dominantBaseline="middle"
                fill="#E7EAF2"
                fontSize={10}
                fontFamily="Inter, sans-serif"
                style={{ pointerEvents: 'none', userSelect: 'none' }}
              >
                {(tabs[innerIdx].title || 'New Tab').slice(0, 16)}
              </text>
            )}
          </svg>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
