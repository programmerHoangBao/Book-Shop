import { useLocation } from 'react-router'
import { ToastProvider } from '../components/ui'
import { AppLayout } from '../layouts/AppLayout'
import { ErrorFallback } from '../pages/ErrorPages'
import { ErrorBoundary } from './ErrorBoundary'
import { AppRoutes } from './routes'

export function App() {
  const location = useLocation()
  return (
    <ToastProvider>
      <AppLayout>
        <ErrorBoundary resetKey={location.key} fallback={<ErrorFallback />}>
          <AppRoutes />
        </ErrorBoundary>
      </AppLayout>
    </ToastProvider>
  )
}
