import { ToastProvider } from '../components/ui'
import { AppLayout } from '../layouts/AppLayout'
import { AppRoutes } from './routes'

export function App() {
  return (
    <ToastProvider>
      <AppLayout>
        <AppRoutes />
      </AppLayout>
    </ToastProvider>
  )
}
