import { Component, type ReactNode } from 'react'

interface Props {
  children: ReactNode
  fallback?: ReactNode
}

interface State {
  hasError: boolean
  error: Error | null
}

export class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props)
    this.state = { hasError: false, error: null }
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error }
  }

  componentDidCatch(error: Error, info: { componentStack: string }): void {
    console.error('[PRISM ErrorBoundary]', error, info.componentStack)
  }

  render(): ReactNode {
    if (this.state.hasError) {
      if (this.props.fallback) return this.props.fallback

      return (
        <div style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          height: '100vh',
          background: '#0B0D12',
          color: '#E7EAF2',
          fontFamily: 'Inter, sans-serif',
          gap: 12,
          padding: 24
        }}>
          <div style={{ fontSize: 32 }}>⚠️</div>
          <div style={{ fontSize: 16, fontWeight: 500 }}>Something went wrong</div>
          <div style={{ fontSize: 12, color: '#8A93A6', textAlign: 'center', maxWidth: 400 }}>
            {this.state.error?.message}
          </div>
          <button
            onClick={() => this.setState({ hasError: false, error: null })}
            style={{
              marginTop: 8,
              padding: '6px 16px',
              background: 'rgba(122,162,255,0.15)',
              border: '1px solid rgba(122,162,255,0.3)',
              borderRadius: 8,
              color: '#7AA2FF',
              cursor: 'pointer',
              fontSize: 13
            }}
          >
            Retry
          </button>
        </div>
      )
    }

    return this.props.children
  }
}
