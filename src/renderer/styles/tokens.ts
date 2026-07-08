// ============================================================
// AURA Design Token System
// §3.2 of the blueprint
// ============================================================

export const glass = {
  surface: {
    chrome:      'rgba(255, 255, 255, 0.06)',
    chromeLight: 'rgba(255, 255, 255, 0.55)',
    wheel:       'rgba(20, 22, 30, 0.40)',
    modal:       'rgba(255, 255, 255, 0.10)',
    tooltip:     'rgba(30, 32, 40, 0.70)',
  },
  blur: {
    subtle: 'blur(8px) saturate(140%)',
    medium: 'blur(14px) saturate(160%)',
    strong: 'blur(18px) saturate(180%)',
  },
  border: {
    hairline:  '1px solid rgba(255, 255, 255, 0.12)',
    highlight: '1px solid rgba(255, 255, 255, 0.22)',
  },
  shadow: {
    lift:     '0 10px 30px rgba(0,0,0,0.35), 0 2px 8px rgba(0,0,0,0.25)',
    innerTop: 'inset 0 1px 0 rgba(255,255,255,0.15)',
  },
  radius: {
    surface: '16px',
    control: '10px',
    pill:    '999px',
  },
  motion: {
    spring: { type: 'spring' as const, stiffness: 380, damping: 32 },
    ease:   [0.22, 1, 0.36, 1] as [number, number, number, number],
    fast:   0.14,
    medium: 0.24,
    slow:   0.40,
  },
} as const

export const palette = {
  dark: {
    bg:      '#0B0D12',
    surface: '#141822',
    text:    '#E7EAF2',
    muted:   '#8A93A6',
    accent:  '#7AA2FF',
    accent2: '#F7C6FF',
    danger:  '#FF6E6E',
  },
  light: {
    bg:      '#F7F8FB',
    surface: '#FFFFFF',
    text:    '#1A1D26',
    muted:   '#6B7280',
    accent:  '#4C6EF5',
    accent2: '#B197FC',
    danger:  '#E03131',
  },
} as const
