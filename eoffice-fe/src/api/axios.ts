import axios from 'axios'
import { useAuthStore } from '../store/authStore'
import type { LoginResponse } from './types'

let getMockFallback: ((url?: string, method?: string, payload?: unknown) => unknown) | null = null
if (import.meta.env.VITE_API_MODE === 'mock') {
  void import('./mockFallback').then((m) => {
    getMockFallback = m.getMockFallback
  })
}

export const api = axios.create({
  baseURL: '/api/v1',
  withCredentials: true,
  headers: { 'Content-Type': 'application/json' },
})

api.interceptors.request.use((config) => {
  const token = useAuthStore.getState().accessToken
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  if (config.data instanceof FormData && config.headers) {
    if ('delete' in config.headers && typeof config.headers.delete === 'function') {
      config.headers.delete('Content-Type')
      config.headers.delete('content-type')
    } else {
      const headersRecord = config.headers as unknown as Record<string, unknown>
      delete headersRecord['Content-Type']
      delete headersRecord['content-type']
    }
  }
  if (config.params && typeof config.params === 'object' && !Array.isArray(config.params)) {
    const cleanedParams: Record<string, unknown> = {}
    for (const [key, value] of Object.entries(config.params)) {
      if (value !== '' && value !== null && value !== undefined) {
        cleanedParams[key] = value
      }
    }
    config.params = cleanedParams
  }
  return config
})

let isRefreshing = false
let failedQueue: Array<{
  resolve: (token: string) => void
  reject: (error: unknown) => void
}> = []

const processQueue = (error: unknown, token: string | null = null) => {
  failedQueue.forEach((prom) => {
    if (error) {
      prom.reject(error)
    } else if (token) {
      prom.resolve(token)
    }
  })
  failedQueue = []
}

let lastProfileModalTrigger = 0
let sessionExpiredTimer: ReturnType<typeof setTimeout> | null = null

api.interceptors.response.use(
  (response) => {
    const correlationId = response.headers?.['x-correlation-id'] || response.headers?.['X-Correlation-Id']
    if (correlationId && (response.data as Record<string, unknown>)) {
      ;(response.data as Record<string, unknown>).correlationId = correlationId
    }
    return response
  },
  async (error) => {
    const original = error.config
    const correlationId = error.response?.headers?.['x-correlation-id'] || error.response?.headers?.['X-Correlation-Id']
    if (correlationId) {
      error.correlationId = correlationId
      if (error.response?.data && typeof error.response.data === 'object') {
        error.response.data.correlationId = correlationId
      }
    }
    const isMock = import.meta.env.VITE_API_MODE === 'mock'
    const status = error.response?.status

    // Only provide mock fallback when explicitly configured in 'mock' mode
    if (isMock && getMockFallback && (status === 500 || status === 502 || status === 503 || status === 404 || !error.response)) {
      let payload = original?.params
      if (original?.data) {
        try {
          payload = typeof original.data === 'string' ? JSON.parse(original.data) : original.data
        } catch {
          payload = original.data
        }
      }
      const fallback = getMockFallback(original?.url, original?.method, payload)
      if (fallback !== undefined) {
        return {
          data: {
            success: true,
            data: fallback,
            content: (fallback as Record<string, unknown>)?.content || fallback,
            message: 'Fallback mock data',
            timestamp: new Date().toISOString(),
          },
          status: 200,
          statusText: 'OK',
          headers: {},
          config: original,
        }
      }
    }

    const isAuthRoute =
      original?.url?.includes('/auth/login') ||
      original?.url?.includes('/auth/register') ||
      original?.url?.includes('/auth/forgot-password') ||
      original?.url?.includes('/auth/reset-password')

    if (error.response?.status === 401 && original && !original._retry && !isAuthRoute) {
      if (isRefreshing) {
        return new Promise<string>((resolve, reject) => {
          failedQueue.push({ resolve, reject })
        })
          .then((token) => {
            original.headers = original.headers ?? {}
            original.headers.Authorization = `Bearer ${token}`
            return api(original)
          })
          .catch((err) => Promise.reject(err))
      }

      original._retry = true
      isRefreshing = true

      try {
        const res = await axios.post(
          '/api/v1/auth/refresh',
          {},
          { withCredentials: true },
        )
        const session = res.data.data as LoginResponse
        const newAccessToken = session.accessToken
        useAuthStore.getState().setSession(session)
        processQueue(null, newAccessToken)
        original.headers = original.headers ?? {}
        original.headers.Authorization = `Bearer ${newAccessToken}`
        return api(original)
      } catch (refreshErr) {
        processQueue(refreshErr, null)
        useAuthStore.getState().clear()
        if (window.location.pathname !== '/login') {
          window.dispatchEvent(new CustomEvent('auth:session-expired'))
          // Fallback if no listener is mounted, clearing existing timer to avoid multiple redirects
          if (sessionExpiredTimer) clearTimeout(sessionExpiredTimer)
          sessionExpiredTimer = setTimeout(() => {
            sessionExpiredTimer = null
            if (window.location.pathname !== '/login') {
              window.location.href = '/login?sessionExpired=true'
            }
          }, 300)
        }
        return Promise.reject(refreshErr)
      } finally {
        isRefreshing = false
      }
    }

    // Catch PROFILE_INCOMPLETE error code per backend spec (code: 'PROFILE_INCOMPLETE')
    const responseCode = error.response?.data?.code || error.response?.data?.errorCode
    const isProfileIncomplete =
      responseCode === 'PROFILE_INCOMPLETE' ||
      (error.response?.status === 403 &&
        (error.response?.data?.message?.includes('hồ sơ') ||
          error.response?.data?.message?.toLowerCase?.().includes('profile')))

    if (isProfileIncomplete && !error.config?.url?.includes('/profile/me')) {
      // Update local store to reflect incomplete profile
      const currentUser = useAuthStore.getState().user
      if (currentUser && currentUser.profileCompleted !== false) {
        useAuthStore.getState().setUser({ ...currentUser, profileCompleted: false })
      }

      const isSilent =
        Boolean((error.config as Record<string, unknown>)?.silent) ||
        Boolean(error.config?.headers?.['X-Silent']) ||
        Boolean(error.config?.params?.size === 1)

      if (!isSilent) {
        // Clear dismissed flag when a user-initiated request was blocked so modal pops up reliably
        sessionStorage.removeItem('profile_modal_dismissed')
        const now = Date.now()
        if (now - lastProfileModalTrigger > 5000) {
          lastProfileModalTrigger = now
          window.dispatchEvent(
            new CustomEvent('open-complete-profile-modal', { detail: { ...error.response?.data, force: true } })
          )
          window.dispatchEvent(
            new CustomEvent('REQUIRE_COMPLETE_PROFILE', { detail: { ...error.response?.data, force: true } })
          )
        }
      }
    } else if (status === 403) {
      // Global 403 Forbidden handler
      const isSilent =
        Boolean((error.config as Record<string, unknown>)?.silent) ||
        Boolean(error.config?.headers?.['X-Silent']) ||
        Boolean(error.config?.headers?.['x-silent'])
      if (!isSilent) {
        const forbiddenMsg =
          error.response?.data?.message ||
          'Bạn không có quyền thực hiện hành động này.'
        window.dispatchEvent(
          new CustomEvent('app:forbidden', { detail: { message: forbiddenMsg } })
        )
      }
    }

    return Promise.reject(error)
  },
)

export const apiClient = api

/**
 * Helper hàm tiện ích unwrap dữ liệu an toàn cho cả 2 kiểu phản hồi:
 * - Dạng 1: BaseResponse<T> -> trả về res.data.data
 * - Dạng 2: Direct payload (DocumentQueryController: /documents/published, /documents/{id}/details) -> trả về res.data
 */
export function extractData<T>(response: { data: unknown }): T {
  const body = response.data as Record<string, unknown> | null | undefined
  if (body && typeof body === 'object' && ('success' in body || 'code' in body) && 'data' in body) {
    return body.data as T
  }
  return response.data as T
}

