// Các component bảo vệ định tuyến theo trạng thái đăng nhập và phân quyền người dùng
import { useEffect, Suspense } from 'react'
import { Navigate, Outlet, Link } from 'react-router-dom'
import { useAuthStore } from '../store/authStore'
import { authApi } from '../api/auth'
import { ROUTES } from '../constants/routes'
import type { Role } from '../constants/roles'
import type { TokenUser } from '../api/types'
import PageLoadingSpinner from '../components/common/PageLoadingSpinner'

// Bảo vệ các route yêu cầu đăng nhập và khôi phục thông tin phiên làm việc khi tải lại trang
export function ProtectedRoute() {
  const token = useAuthStore((s) => s.accessToken)
  const isRecovered = useAuthStore((s) => s.isSessionRecovered)
  const setUser = useAuthStore((s) => s.setUser)
  const clear = useAuthStore((s) => s.clear)
  const setSessionRecovered = useAuthStore((s) => s.setSessionRecovered)

  // Gọi API lấy thông tin người dùng hiện tại nếu có token nhưng chưa khôi phục phiên
  useEffect(() => {
    if (!token) {
      setSessionRecovered(true)
      return
    }

    if (isRecovered) return

    let isMounted = true
    authApi
      .me()
      .then((res) => {
        if (!isMounted) return
        const freshUser = (res.data?.data || res.data) as unknown as TokenUser
        if (freshUser) {
          setUser(freshUser)
        }
        setSessionRecovered(true)
      })
      .catch((err) => {
        if (!isMounted) return
        const status = err?.response?.status
        const errorCode = err?.response?.data?.code || err?.response?.data?.errorCode
        const isAuthError =
          status === 401 ||
          status === 423 ||
          errorCode === 'SESSION_EXPIRED' ||
          errorCode === 'ACCOUNT_LOCKED' ||
          errorCode === 'ACCOUNT_DISABLED'
        if (isAuthError) {
          clear()
        }
        setSessionRecovered(true)
      })

    return () => {
      isMounted = false
    }
  }, [token, isRecovered, setUser, clear, setSessionRecovered])

  if (!token) return <Navigate to={ROUTES.login} replace />

  // Hiển thị màn hình chờ trong lúc đang khôi phục phiên làm việc
  if (!isRecovered) {
    return (
      <div className="flex h-screen w-screen items-center justify-center bg-canvas">
        <div className="flex flex-col items-center gap-3">
          <div className="w-8 h-8 border-2 border-brand border-t-transparent rounded-full animate-spin" />
          <p className="text-dim text-xs font-medium">Đang khôi phục phiên làm việc...</p>
        </div>
      </div>
    )
  }

  return <Outlet />
}

// Điều hướng người dùng đã đăng nhập khỏi các trang công khai như đăng nhập
export function PublicRoute() {
  const token = useAuthStore((s) => s.accessToken)
  if (token) return <Navigate to={ROUTES.vanBan} replace />
  return (
    <Suspense fallback={<PageLoadingSpinner />}>
      <Outlet />
    </Suspense>
  )
}

// Kiểm tra vai trò người dùng trước khi cho phép truy cập route được phân quyền
export function RequireRole({ allowedRoles }: { allowedRoles: Role[] }) {
  const user = useAuthStore((s) => s.user)
  const isRecovered = useAuthStore((s) => s.isSessionRecovered)

  if (!isRecovered) {
    return <PageLoadingSpinner />
  }

  if (!user) return <Navigate to={ROUTES.login} replace />

  // Hiển thị trang thông báo lỗi 403 khi vai trò hiện tại không nằm trong danh sách cho phép
  if (!allowedRoles.includes(user.role)) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center p-6 bg-canvas">
        <div className="bg-canvas border border-rule rounded-sm p-8 max-w-md w-full text-center space-y-4">
          <div className="w-12 h-12 rounded-sm bg-bad/5 border border-bad/30 text-bad mx-auto flex items-center justify-center">
            <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
          </div>
          <h2 className="font-display font-bold text-ink text-lg">403 - Không có quyền truy cập</h2>
          <p className="text-dim text-xs leading-relaxed">
            Chức năng này yêu cầu quyền: <span className="font-semibold text-brand">{allowedRoles.join(', ')}</span>.
            <br />
            Tài khoản của bạn hiện có vai trò: <span className="font-semibold text-bad">{user.role}</span>.
          </p>
          <div className="pt-2">
            <Link
              to={ROUTES.vanBan}
              className="inline-flex items-center justify-center px-4 py-2 bg-brand text-white rounded-sm text-xs font-medium hover:bg-brand-dim transition-colors"
            >
              Quay lại danh sách văn bản
            </Link>
          </div>
        </div>
      </div>
    )
  }

  return <Outlet />
}
