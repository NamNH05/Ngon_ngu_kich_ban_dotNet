import { create } from 'zustand'
import type { LoginResponse, TokenUser } from '../api/types'

interface AuthState {
  accessToken: string | null
  user: TokenUser | null
  isSessionRecovered: boolean
  setSession: (session: LoginResponse) => void
  setUser: (user: TokenUser) => void
  setAccessToken: (token: string) => void
  updateProfileCompleted: (accessToken: string, updatedProfile: Partial<TokenUser>) => void
  setSessionRecovered: (val: boolean) => void
  clear: () => void
  logout: () => void
}

// Clean up any sensitive cached user objects
try {
  localStorage.removeItem('access_token')
  localStorage.removeItem('auth_user')
} catch {
  // ignore
}

// Retrieve from sessionStorage (memory-scoped session storage per backend security recommendation)
const savedToken = sessionStorage.getItem('access_token')
let savedUser: TokenUser | null = null
try {
  const raw = sessionStorage.getItem('auth_user')
  if (raw) savedUser = JSON.parse(raw)
} catch {
  // ignore
}

/**
 * Phạm vi lưu trữ thông tin nhận dạng cá nhân (PII Storage Scope):
 * - Tuyệt đối không lưu trữ thông tin nhạy cảm vào localStorage / sessionStorage
 *   (ví dụ: CCCD/CMND, ngày sinh, số điện thoại, quê quán, dân tộc, tôn giáo, mức lương).
 * - sessionStorage chỉ lưu trữ tập thuộc tính hiển thị cơ bản tối thiểu (id, username, displayName,
 *   fullName, role, profileCompleted, avatarUrl) để duy trì phiên làm việc cho UI Topbar/Sidebar.
 * - Toàn bộ hồ sơ lý lịch chi tiết (MeResponse) chỉ được lưu trữ trong in-memory state của Zustand,
 *   sẽ tự động giải phóng khi đóng tab trình duyệt để tuân thủ quy định bảo vệ dữ liệu cá nhân.
 */
function sanitizeUserForStorage(user: TokenUser | null): Partial<TokenUser> | null {
  if (!user) return null
  return {
    id: user.id,
    username: user.username,
    displayName: user.displayName || user.fullName,
    fullName: user.fullName,
    role: user.role,
    profileCompleted: user.profileCompleted,
    avatarUrl: user.avatarUrl,
  }
}

export const useAuthStore = create<AuthState>((set, get) => ({
  accessToken: savedToken,
  user: savedUser,
  isSessionRecovered: !savedToken, // If no saved token, nothing to recover
  setSession: (session) => {
    sessionStorage.removeItem('profile_modal_dismissed')
    sessionStorage.removeItem('force_pwd_dismissed')
    if (session.accessToken) sessionStorage.setItem('access_token', session.accessToken)
    if (session.user) {
      const sanitized = sanitizeUserForStorage(session.user)
      sessionStorage.setItem('auth_user', JSON.stringify(sanitized))
    }
    set({ accessToken: session.accessToken, user: session.user, isSessionRecovered: true })
  },
  setUser: (user) => {
    if (user) {
      const sanitized = sanitizeUserForStorage(user)
      sessionStorage.setItem('auth_user', JSON.stringify(sanitized))
    }
    set({ user })
  },
  setAccessToken: (accessToken) => {
    if (accessToken) sessionStorage.setItem('access_token', accessToken)
    set({ accessToken })
  },
  updateProfileCompleted: (accessToken, updatedProfile) => {
    sessionStorage.removeItem('profile_modal_dismissed')
    if (accessToken) {
      sessionStorage.setItem('access_token', accessToken)
    }
    set((state) => {
      const current = state.user || savedUser || ({} as TokenUser)
      const mergedUser: TokenUser = {
        ...current,
        ...updatedProfile,
        displayName:
          updatedProfile.fullName ||
          updatedProfile.displayName ||
          current.displayName ||
          current.username ||
          '',
        profileCompleted: true,
      } as TokenUser
      const sanitized = sanitizeUserForStorage(mergedUser)
      sessionStorage.setItem('auth_user', JSON.stringify(sanitized))
      return {
        accessToken: accessToken || state.accessToken,
        user: mergedUser,
      }
    })
  },
  setSessionRecovered: (isSessionRecovered) => set({ isSessionRecovered }),
  clear: () => {
    sessionStorage.removeItem('profile_modal_dismissed')
    sessionStorage.removeItem('force_pwd_dismissed')
    sessionStorage.removeItem('access_token')
    sessionStorage.removeItem('auth_user')
    try {
      localStorage.removeItem('access_token')
      localStorage.removeItem('auth_user')
      // Dọn dẹp dữ liệu thông báo đã đọc được gắn theo user ID
      Object.keys(localStorage).forEach((key) => {
        if (key.startsWith('eoffice_read_notifications_')) {
          localStorage.removeItem(key)
        }
      })
    } catch {
      // ignore
    }
    set({ accessToken: null, user: null, isSessionRecovered: true })
  },
  logout: () => {
    get().clear()
  },
}))
