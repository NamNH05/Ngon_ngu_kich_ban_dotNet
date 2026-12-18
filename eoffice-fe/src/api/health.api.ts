import { api } from './axios'

export interface HealthResult {
  status?: string
  service?: string
  timestamp?: string
  [key: string]: unknown
}

export const healthApi = {
  check: async (): Promise<HealthResult> => {
    try {
      await api.get('/auth/me', { timeout: 6000 })
      return {
        status: 'UP',
        service: 'eoffice-be',
        timestamp: new Date().toISOString(),
      }
    } catch (err: unknown) {
      const status = (err as { response?: { status?: number } })?.response?.status
      // Mã phản hồi HTTP hợp lệ (< 500) chứng tỏ máy chủ backend đang hoạt động bình thường
      if (status && status < 500) {
        return {
          status: 'UP',
          service: 'eoffice-be',
          timestamp: new Date().toISOString(),
        }
      }
      throw err
    }
  },
}

export default healthApi
