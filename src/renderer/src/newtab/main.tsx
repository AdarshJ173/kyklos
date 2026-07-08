import React from 'react'
import ReactDOM from 'react-dom/client'
import NewTabApp from './NewTabApp'
import '../../styles/globals.css'
import '../../styles/glass.css'

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <NewTabApp />
  </React.StrictMode>,
)
