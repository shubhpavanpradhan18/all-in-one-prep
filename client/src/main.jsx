import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
// Fonts ship with the app instead of loading from Google at runtime, so
// they work on college networks that block font CDNs.
import '@fontsource/atkinson-hyperlegible/latin-400.css'
import '@fontsource/atkinson-hyperlegible/latin-700.css'
import '@fontsource-variable/bricolage-grotesque/index.css'
import './index.css'
import App from './App.jsx'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
