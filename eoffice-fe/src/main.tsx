import { StrictMode, useEffect } from 'react'
import { createRoot } from 'react-dom/client'
import { RouterProvider } from 'react-router-dom'
import { ConfigProvider } from 'antd'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
// Chỉ nạp index.css để tránh globals.css ghi đè chiều cao và phông chữ
import './index.css'
import { router } from './routes'
import { theme } from './styles/theme'
import { logEnvBanner } from './utils/envLogger'
import { authApi } from './api/auth'
import { useAuthStore } from './store/authStore'
import { ErrorBoundary } from './components/common/ErrorBoundary'
import ToastContainer from './components/common/ToastContainer'

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
      staleTime: 5 * 60 * 1000, // 5 minutes
    },
  },
})

function SessionBootstrap() {
  const accessToken = useAuthStore((state) => state.accessToken)
  const setUser = useAuthStore((state) => state.setUser)

  useEffect(() => {
    if (!accessToken) return
    let active = true
    void authApi.me()
      .then((response) => {
        if (active) setUser(response.data.data)
      })
      .catch(() => {
        // The response interceptor handles expired sessions; preserve non-auth errors.
      })
    return () => {
      active = false
    }
  }, [accessToken, setUser])

  return <RouterProvider router={router} />
}

if (import.meta.env.DEV) {
  logEnvBanner()
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ErrorBoundary>
      <ConfigProvider theme={theme}>
        <QueryClientProvider client={queryClient}>
          <SessionBootstrap />
          {/* Container hiển thị thông báo toast toàn ứng dụng */}
          <ToastContainer />
        </QueryClientProvider>
      </ConfigProvider>
    </ErrorBoundary>
  </StrictMode>,
)

if (import.meta.env.VITE_API_MODE === 'mock') {
  import('./mocks/browser')
    .then(({ worker }) => {
      worker.start({
        onUnhandledRequest: 'bypass',
      }).catch((err) => {
        if (import.meta.env.DEV) {
          console.warn('[MSW] Worker initialization warning:', err)
        }
      })
    })
    .catch((err) => {
      if (import.meta.env.DEV) {
        console.warn('[MSW] Worker import warning:', err)
      }
    })
} else {
  // Ensure any previously registered MSW worker is completely unregistered
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.getRegistrations().then((registrations) => {
      for (const registration of registrations) {
        registration.unregister()
      }
    })
  }
}
