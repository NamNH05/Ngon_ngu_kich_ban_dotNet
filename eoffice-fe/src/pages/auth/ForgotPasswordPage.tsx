// Trang quên mật khẩu theo bố cục 2 cột chuẩn Swiss Minimalism
import { useState, useEffect, type FormEvent } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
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

// Component trang yêu cầu gửi liên kết đặt lại mật khẩu qua email
export default function ForgotPasswordPage() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const token = searchParams.get('token') || ''

  // Nếu truy cập qua link email có chứa token, tự động chuyển sang trang Đặt lại mật khẩu
  useEffect(() => {
    if (token) {
      navigate(`${ROUTES.resetPassword}?token=${encodeURIComponent(token)}`, { replace: true })
    }
  }, [token, navigate])

  const [email, setEmail] = useState('')
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  // Gửi yêu cầu cấp lại mật khẩu tới địa chỉ email đã đăng ký
  async function handleRequest(event: FormEvent) {
    event.preventDefault()
    setError('')
    setMessage('')
    setLoading(true)
    try {
      await authApi.forgotPassword({ email: email.trim() })
      setMessage('Nếu email tồn tại trên hệ thống, liên kết đặt lại mật khẩu đã được gửi. Hãy kiểm tra hộp thư của bạn.')
    } catch (requestError: unknown) {
      setError(axios.isAxiosError(requestError) ? requestError.response?.data?.message || 'Không thể gửi yêu cầu. Vui lòng thử lại.' : 'Không thể gửi yêu cầu. Vui lòng thử lại.')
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
            Khôi phục quyền truy cập tài khoản cán bộ thông qua liên kết xác thực gửi về email đơn vị.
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

      {/* Cột phải: biểu mẫu khôi phục mật khẩu căn giữa trên nền trắng */}
      <main className="flex items-center justify-center px-6 py-10 sm:px-12 lg:px-16 bg-canvas">
        <div className="w-full max-w-md">
          <button
            type="button"
            onClick={() => navigate(ROUTES.login)}
            className="text-dim hover:text-ink text-xs font-medium mb-6 inline-flex items-center cursor-pointer transition-colors"
          >
            Quay lại đăng nhập
          </button>

          <h2 className="text-2xl font-bold text-ink mb-1.5">Quên mật khẩu</h2>
          <p className="text-dim text-sm mb-6">
            Nhập địa chỉ email trường đã đăng ký để nhận liên kết đặt lại mật khẩu.
          </p>

          <form onSubmit={handleRequest} className="space-y-4">
            <div>
              <label className="block text-dim text-xs font-medium mb-1.5">Địa chỉ Email</label>
              <input
                type="email"
                required
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="ten@epu.edu.vn"
                className="w-full bg-canvas border border-rule rounded-sm px-3.5 py-2.5 text-ink text-sm focus:border-brand transition-colors"
              />
            </div>

            {error && (
              <AlertBanner variant="bad">
                {error}
              </AlertBanner>
            )}

            {message && (
              <AlertBanner variant="ok">
                {message}
              </AlertBanner>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-brand hover:bg-brand-dim disabled:opacity-50 text-white font-semibold text-sm py-2.5 rounded-sm transition-colors cursor-pointer"
            >
              {loading ? 'Đang gửi yêu cầu...' : 'Gửi liên kết đặt lại mật khẩu'}
            </button>
          </form>
        </div>
      </main>
    </div>
  )
}
