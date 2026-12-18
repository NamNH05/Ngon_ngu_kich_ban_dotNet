// Trang đăng nhập hệ thống theo bố cục 2 cột bất đối xứng chuẩn Swiss Minimalism
import { useState, type FormEvent } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import axios from 'axios'
import type { TokenUser } from '../../api/types'
import { useAuthStore } from '../../store/authStore'
import { ROUTES } from '../../constants/routes'
import { authApi, login } from '../../api/auth'
import AlertBanner from '../../components/common/AlertBanner'

interface LoginPageProps {
  onLogin?: (user: TokenUser) => void
}

// Danh sách điểm nhấn nghiệp vụ hiển thị ở cột nhận diện bên trái
const AUTH_HIGHLIGHTS = [
  'Quy trình phê duyệt đa cấp theo thẩm quyền chức vụ',
  'Tra cứu văn bản nhanh chóng, nhật ký kiểm vết chi tiết',
  'Đồng bộ và phân quyền chặt chẽ theo sơ đồ tổ chức',
]

// Component trang đăng nhập cán bộ / giảng viên
export default function LoginPage({ onLogin }: LoginPageProps) {
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const navigate = useNavigate()
  const setSession = useAuthStore((s) => s.setSession)

  // Xử lý xác thực tài khoản, đồng bộ thông tin người dùng và điều hướng sau đăng nhập
  async function handleLoginWithCredentials(loginUsername: string, loginPassword: string) {
    setError('')
    setLoading(true)

    try {
      const result = await login(loginUsername, loginPassword)

      // Lưu phiên đăng nhập vào Zustand store
      setSession(result)

      // Gọi API lấy thông tin mới nhất để kiểm tra trạng thái hoàn thiện hồ sơ
      try {
        const meRes = await authApi.me()
        const freshUser = (meRes.data?.data || meRes.data) as TokenUser
        if (freshUser) {
          useAuthStore.getState().setUser(freshUser)
          if (freshUser.profileCompleted === false) {
            sessionStorage.removeItem('profile_modal_dismissed')
            window.dispatchEvent(new CustomEvent('open-complete-profile-modal', { detail: { manual: true } }))
          }
        }
      } catch {
        // Giữ nguyên phiên đăng nhập đã lưu nếu gọi /me thất bại
      }

      if (onLogin) {
        onLogin(result.user)
      }

      navigate(ROUTES.vanBan, { replace: true })
    } catch (requestError: unknown) {
      // Phân tích lỗi trả về từ Axios hoặc lỗi hệ thống
      if (axios.isAxiosError(requestError)) {
        const response = requestError.response?.data as { message?: string; errorCode?: string } | undefined
        setError(response?.message || requestError.message || 'Không thể đăng nhập. Vui lòng thử lại.')
      } else {
        setError(requestError instanceof Error ? requestError.message : 'Không thể đăng nhập. Vui lòng thử lại.')
      }
    } finally {
      setLoading(false)
    }
  }

  // Xử lý sự kiện submit biểu mẫu đăng nhập
  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    await handleLoginWithCredentials(username, password)
  }

  return (
    <div className="min-h-screen bg-canvas text-ink grid grid-cols-1 lg:grid-cols-[420px_1fr]">
      {/* Cột trái: nhận diện hệ thống eOffice - EPU */}
      <aside className="bg-surface border-b lg:border-b-0 lg:border-r border-rule p-8 lg:p-12 flex flex-col justify-between gap-8">
        <div>
          <div className="flex items-center gap-3 mb-10 lg:mb-14">
            <div className="w-10 h-10 rounded-sm bg-brand flex items-center justify-center text-white font-bold text-sm shrink-0">
              ĐH
            </div>
            <div>
              <div className="font-semibold text-ink text-sm">
                Trường Đại học Điện Lực
              </div>
              <div className="text-xs text-dim">
                eOffice - EPU · Văn phòng điện tử
              </div>
            </div>
          </div>

          <h1 className="text-2xl lg:text-3xl font-bold text-ink leading-tight mb-4">
            Hệ thống Quản lý
            <br />
            <span className="text-brand">Văn bản & Điều hành</span>
          </h1>

          <p className="text-dim text-sm leading-relaxed mb-8">
            Giải pháp số hóa toàn diện quy trình soạn thảo, phê duyệt, ký số và phát hành văn bản điện tử nội bộ trường.
          </p>

          <ul className="space-y-3">
            {AUTH_HIGHLIGHTS.map((item) => (
              <li key={item} className="flex items-start gap-3 text-xs text-dim leading-relaxed">
                <span className="w-1.5 h-1.5 bg-brand shrink-0 mt-1.5" aria-hidden="true" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="text-faint text-xs pt-6 border-t border-rule">
          © 2026 EPU e-Office.
        </div>
      </aside>

      {/* Cột phải: biểu mẫu đăng nhập căn giữa trên nền trắng */}
      <main className="flex items-center justify-center px-6 py-10 sm:px-12 lg:px-16 bg-canvas">
        <div className="w-full max-w-md">
          <div className="mb-8">
            <h2 className="text-2xl font-bold text-ink mb-1.5">
              Đăng nhập hệ thống
            </h2>
            <p className="text-dim text-sm">
              Nhập email và mật khẩu cán bộ / giảng viên để tiếp tục
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <label className="block">
              <span className="block text-dim text-xs font-medium mb-1.5">
                Tên đăng nhập
              </span>
              <input
                type="text"
                value={username}
                onChange={(event) => setUsername(event.target.value)}
                required
                placeholder="admin"
                className="w-full rounded-sm bg-canvas border border-rule px-3.5 py-2.5 text-sm text-ink focus:border-brand transition-colors"
              />
            </label>

            <label className="block">
              <span className="block text-dim text-xs font-medium mb-1.5">
                Mật khẩu
              </span>
              <input
                type="password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                required
                className="w-full rounded-sm bg-canvas border border-rule px-3.5 py-2.5 text-sm text-ink focus:border-brand transition-colors"
              />
            </label>

            {error && (
              <AlertBanner variant="bad">
                {error}
              </AlertBanner>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-sm bg-brand hover:bg-brand-dim px-4 py-2.5 text-sm font-semibold text-white transition-colors disabled:opacity-60 cursor-pointer"
            >
              {loading ? 'Đang xác thực...' : 'Đăng nhập'}
            </button>
          </form>

          <div className="mt-4 flex items-center justify-end text-xs">
            <Link to={ROUTES.forgotPassword} className="text-brand hover:underline">
              Quên mật khẩu?
            </Link>
          </div>
        </div>
      </main>
    </div>
  )
}
