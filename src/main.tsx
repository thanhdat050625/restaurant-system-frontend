import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
import ErrorBoundary from './components/common/ErrorBoundary'
import AppCrashFallback from './components/common/AppCrashFallback'
import { installGlobalErrorHandlers } from './services/clientErrorReporter'

installGlobalErrorHandlers()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ErrorBoundary fallback={<AppCrashFallback />}>
      <App />
    </ErrorBoundary>
  </StrictMode>,
)
