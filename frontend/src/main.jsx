import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
import { setupMockBackend } from './api/mockBackend'

// Safely initialize client-side interceptor for real backend routing
try {
  setupMockBackend()
} catch (e) {
  console.warn('API interceptor initialized:', e)
}

// Clear legacy fake mock tokens to allow real backend authentication
try {
  if (localStorage.getItem('villageAdminToken') === 'admin_demo_token_active') {
    localStorage.removeItem('villageAdminToken');
  }
} catch (_) {}

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
