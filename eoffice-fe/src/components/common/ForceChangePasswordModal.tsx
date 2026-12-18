// Hộp thoại bắt buộc người dùng đổi mật khẩu khi đăng nhập lần đầu
import { useState, type FormEvent } from 'react'
import axios from 'axios'
import { authApi } from '../../api/auth'
import { useAuthStore } from '../../store/authStore'
import AlertBanner from './AlertBanner'

const PASSWORD_REGEX = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/

// Hiển thị modal ép buộc đổi mật khẩu nếu tài khoản có cờ mustChangePassword
export default function ForceChangePasswordModal() {
  const user = useAuthStore((state) => state.user)
  const setUser = useAuthStore((state) => state.setUser)
  const logout = useAuthStore((state) => state.logout)

  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [token, setToken] = useState('')
  const [loading, setLoading] = useState(false)
  const [sendingToken, setSendingToken] = useState(false)
  const [error, setError] = useState('')

  if (!user || !user.mustChangePassword) {
    return null
  }
  const currentUser = user

  // Gửi yêu cầu cấp mã xác thực đổi mật khẩu về email của người dùng
  async function handleSendToken() {
    if (!currentUser.email) {
      setError('Tài khoản chưa có email để nhận mã xác thực.')
      return
    }
    setSendingToken(true)
    setError('')
    try {
      await authApi.forgotPassword({ email: currentUser.email })
    } catch (err: unknown) {
      const message = axios.isAxiosError(err) ? err.response?.data?.message : undefined
      setError(message || 'Không thể gửi mã xác thực. Vui lòng thử lại.')
    } finally {
      setSendingToken(false)
    }
  }

  // Kiểm tra hợp lệ mật khẩu mới và gửi yêu cầu đặt lại mật khẩu lên máy chủ
  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setError('')

    if (!PASSWORD_REGEX.test(newPassword)) {
      return setError('Mật khẩu mới phải có tối thiểu 8 ký tự, bao gồm ít nhất 1 chữ hoa, 1 chữ thường, 1 chữ số và 1 ký tự đặc biệt (@$!%*?&).')
    }
    if (newPassword !== confirmPassword) {
      return setError('Mật khẩu xác nhận không khớp.')
    }
    if (!token.trim()) {
      return setError('Vui lòng nhập mã xác thực được gửi tới email.')
    }

    setLoading(true)
    try {
      await authApi.resetPassword({
        token: token.trim(),
        newPassword,
      })
      setUser({ ...currentUser, mustChangePassword: false })
    } catch (err: unknown) {
      if (axios.isAxiosError(err)) {
        const msg = err.response?.data?.message || 'Cập nhật mật khẩu thất bại. Vui lòng thử lại.'
        setError(msg)
      } else {
        setError('Không thể kết nối đến máy chủ.')
      }
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 bg-ink/50 flex items-center justify-center p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="force-password-title"
        className="bg-canvas border border-rule rounded-sm p-6 max-w-md w-full space-y-4"
      >
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-sm bg-warn/5 border border-warn/30 flex items-center justify-center text-warn shrink-0">
            <svg className="w-5 h-5 text-warn" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
          </div>
          <div>
            <h2 id="force-password-title" className="font-display font-bold text-ink text-base">Bắt buộc đổi mật khẩu</h2>
            <p className="text-dim text-xs mt-0.5">Tài khoản của bạn yêu cầu thay đổi mật khẩu lần đầu</p>
          </div>
        </div>

        <p className="text-dim text-xs leading-relaxed">
          Để đảm bảo an toàn thông tin theo chính sách bảo mật hệ thống E-Office, vui lòng thiết lập mật khẩu mới trước khi tiếp tục làm việc.
        </p>

        <form onSubmit={handleSubmit} className="space-y-3 pt-2">
          <div>
            <label className="block text-dim text-xs mb-1 font-medium">Mã xác thực</label>
            <div className="flex gap-2">
              <input
                type="text"
                required
                value={token}
                onChange={(e) => setToken(e.target.value)}
                placeholder="Token từ email"
                className="min-w-0 flex-1 bg-canvas border border-rule rounded-sm px-3 py-2 text-ink text-xs font-mono focus:border-brand"
              />
              <button
                type="button"
                disabled={sendingToken}
                onClick={() => void handleSendToken()}
                className="shrink-0 bg-surface hover:bg-surface-dim border border-rule text-brand text-xs font-medium px-3 rounded-sm disabled:opacity-50 cursor-pointer transition-colors"
              >
                {sendingToken ? 'Đang gửi...' : 'Gửi mã'}
              </button>
            </div>
          </div>

          <div>
            <label className="block text-dim text-xs mb-1 font-medium">Mật khẩu mới</label>
            <input
              type="password"
              required
              minLength={8}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="Tối thiểu 8 ký tự"
              className="w-full bg-canvas border border-rule rounded-sm px-3 py-2 text-ink text-xs focus:border-brand"
            />
          </div>

          <div>
            <label className="block text-dim text-xs mb-1 font-medium">Xác nhận mật khẩu</label>
            <input
              type="password"
              required
              minLength={8}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Nhập lại mật khẩu mới"
              className="w-full bg-canvas border border-rule rounded-sm px-3 py-2 text-ink text-xs focus:border-brand"
            />
          </div>

          {error && <AlertBanner variant="bad">{error}</AlertBanner>}

          <div className="flex gap-2 pt-2 border-t border-rule">
            <button
              type="button"
              onClick={() => logout()}
              className="flex-1 bg-surface border border-rule hover:bg-surface-dim text-ink text-xs font-medium py-2 rounded-sm transition-colors cursor-pointer"
            >
              Đăng xuất
            </button>
            <button
              type="submit"
              disabled={loading}
              className="flex-1 bg-brand hover:bg-brand-dim text-white text-xs font-medium py-2 rounded-sm disabled:opacity-50 transition-colors cursor-pointer"
            >
              {loading ? 'Đang lưu...' : 'Xác nhận đổi'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
