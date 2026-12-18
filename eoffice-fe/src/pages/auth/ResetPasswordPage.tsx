// Trang đặt lại mật khẩu theo bố cục 2 cột chuẩn Swiss Minimalism
import { useState, useEffect, type FormEvent } from 'react'
import { useNavigate, useSearchParams, Link } from 'react-router-dom'
import axios from 'axios'
import { authApi } from '../../api/auth'
import { ROUTES } from '../../constants/routes'
import AlertBanner from '../../components/common/AlertBanner'

// Danh sách điểm nhấn nghiệp vụ hiển thị ở cột nhận diện bên trái
const AUTH_HIGHLIGHTS = [
  'Quy trình phê duyệt đa cấp theo thẩm quyền chức vụ',
  'Tra cứu văn bản nhanh chóng, nhật ký kiểm vết chi tiết',
  'Đồng bộ và phân quyền chặt chẽ theo sơ đồ tổ chức',
]

// Component thanh đo độ mạnh mật khẩu theo thang màu chuẩn Swiss
function PasswordStrength({ password }: { password: string }) {
  const checks = [
    password.length >= 8,
    /[A-Z]/.test(password),
    /[0-9]/.test(password),
    /[^A-Za-z0-9]/.test(password),
  ]
  const score = checks.filter(Boolean).length

  if (!password) return null

  return (
    <div className="mt-2 space-y-1">
      <div className="flex gap-1">
        {[1, 2, 3, 4].map((item) => (
          <div
            key={item}
            className={`h-1 flex-1 rounded-sm transition-colors duration-200 ${
              item <= score
                ? score <= 1
                  ? 'bg-bad'
                  : score <= 2
                  ? 'bg-warn'
                  : score <= 3
                  ? 'bg-brand'
                  : 'bg-ok'
                : 'bg-rule'
            }`}
          />
        ))}
      </div>
      <p className="text-xs text-dim">
        {score <= 1
          ? 'Mật khẩu yếu (cần tối thiểu 8 ký tự, chữ hoa, số & ký tự đặc biệt)'
          : score <= 2
          ? 'Mật khẩu trung bình'
          : score <= 3
          ? 'Mật khẩu khá an toàn'
          : 'Mật khẩu rất mạnh'}
      </p>
    </div>
  )
}

// Component trang đặt lại mật khẩu từ mã token xác thực
export default function ResetPasswordPage() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const tokenParam = searchParams.get('token') || ''

  const [token, setToken] = useState(tokenParam)
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  // Đồng bộ token từ query parameter khi URL thay đổi
  useEffect(() => {
    if (tokenParam) {
      setToken(tokenParam)
    }
  }, [tokenParam])

  // Kiểm tra hợp lệ và gọi API cập nhật mật khẩu mới
  async function handleReset(event: FormEvent) {
    event.preventDefault()
    setError('')
    setMessage('')

    if (!token.trim()) {
      return setError('Mã xác thực (Token) không được để trống.')
    }
    if (newPassword.length < 8) {
      return setError('Mật khẩu mới phải có tối thiểu 8 ký tự.')
    }
    if (newPassword !== confirmPassword) {
      return setError('Mật khẩu xác nhận không khớp.')
    }

    setLoading(true)
    try {
      await authApi.resetPassword({
        token: token.trim(),
        newPassword,
      })
      setMessage('Đặt lại mật khẩu thành công! Bạn có thể đăng nhập bằng mật khẩu mới.')
      setNewPassword('')
      setConfirmPassword('')
    } catch (err: unknown) {
      if (axios.isAxiosError(err)) {
        const serverMsg = err.response?.data?.message || err.response?.data?.errorCode
        if (serverMsg === 'INVALID_TOKEN') {
          setError('Mã xác thực (Token) không hợp lệ hoặc đã hết hạn.')
        } else {
          setError(serverMsg || 'Đặt lại mật khẩu thất bại. Vui lòng thử lại.')
        }
      } else {
        setError('Đã xảy ra lỗi kết nối. Vui lòng thử lại sau.')
      }
    } finally {
      setLoading(false)
    }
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
            Thiết lập mật khẩu mới để bảo vệ tài khoản cán bộ và tiếp tục làm việc trên hệ thống.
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

      {/* Cột phải: biểu mẫu đặt lại mật khẩu căn giữa trên nền trắng */}
      <main className="flex items-center justify-center px-6 py-10 sm:px-12 lg:px-16 bg-canvas">
        <div className="w-full max-w-md space-y-6">
          <div>
            <Link
              to={ROUTES.login}
              className="inline-flex items-center text-xs font-medium text-dim hover:text-ink transition-colors mb-5"
            >
              Quay lại đăng nhập
            </Link>
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-sm bg-surface border border-rule flex items-center justify-center text-brand shrink-0">
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                </svg>
              </div>
              <div>
                <h2 className="font-bold text-ink text-2xl">Đặt lại mật khẩu</h2>
                <p className="text-dim text-xs mt-0.5">Hệ thống Văn phòng điện tử E-Office</p>
              </div>
            </div>
          </div>

          {message ? (
            <div className="space-y-4">
              <AlertBanner variant="ok" title="Thành công!">
                {message}
              </AlertBanner>
              <button
                type="button"
                onClick={() => navigate(ROUTES.login)}
                className="w-full bg-brand hover:bg-brand-dim text-white text-sm font-semibold py-2.5 rounded-sm transition-colors cursor-pointer"
              >
                Đăng nhập ngay
              </button>
            </div>
          ) : (
            <form onSubmit={handleReset} className="space-y-4">
              {!tokenParam && (
                <div>
                  <label className="block text-dim text-xs font-medium mb-1.5">Mã Token đặt lại</label>
                  <input
                    type="text"
                    required
                    value={token}
                    onChange={(e) => setToken(e.target.value)}
                    placeholder="Dán mã token từ email của bạn"
                    className="w-full bg-canvas border border-rule rounded-sm px-3.5 py-2.5 text-ink text-xs font-mono focus:border-brand transition-colors"
                  />
                </div>
              )}

              <div>
                <label className="block text-dim text-xs font-medium mb-1.5">Mật khẩu mới</label>
                <input
                  type="password"
                  required
                  minLength={8}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Nhập mật khẩu mới (tối thiểu 8 ký tự)"
                  className="w-full bg-canvas border border-rule rounded-sm px-3.5 py-2.5 text-ink text-sm focus:border-brand transition-colors"
                />
                <PasswordStrength password={newPassword} />
              </div>

              <div>
                <label className="block text-dim text-xs font-medium mb-1.5">Xác nhận mật khẩu mới</label>
                <input
                  type="password"
                  required
                  minLength={8}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Nhập lại mật khẩu mới"
                  className="w-full bg-canvas border border-rule rounded-sm px-3.5 py-2.5 text-ink text-sm focus:border-brand transition-colors"
                />
              </div>

              {error && (
                <AlertBanner variant="bad">
                  {error}
                </AlertBanner>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full bg-brand hover:bg-brand-dim text-white font-semibold text-sm py-2.5 rounded-sm disabled:opacity-50 transition-colors cursor-pointer"
              >
                {loading ? 'Đang cập nhật...' : 'Cập nhật mật khẩu'}
              </button>
            </form>
          )}
        </div>
      </main>
    </div>
  )
}
