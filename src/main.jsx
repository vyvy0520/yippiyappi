import './lib/warm.js'
import Launch from './components/Launch.jsx'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router'
import App from './App.jsx'
import './index.css'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <App />
      <Launch />
    </BrowserRouter>
  </StrictMode>,
)

// iPhone ignores the zoom setting, so pinching is stopped here too
document.addEventListener('gesturestart', (event) => event.preventDefault())
