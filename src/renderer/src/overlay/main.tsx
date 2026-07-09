import React from 'react'
import ReactDOM from 'react-dom/client'
import OverlayApp from './OverlayApp'
import { ErrorBoundary } from '../components/ErrorBoundary'
import '../../styles/globals.css'
import '../../styles/glass.css'

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <ErrorBoundary>
      <OverlayApp />
    </ErrorBoundary>
  </React.StrictMode>
)
