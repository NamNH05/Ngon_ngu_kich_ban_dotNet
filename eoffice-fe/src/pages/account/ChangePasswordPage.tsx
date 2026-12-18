// Trang đổi mật khẩu tài khoản theo chuẩn Swiss Minimalism
import { useState, type FormEvent } from 'react'
import axios from 'axios'
import { authApi } from '../../api/auth'
import type { TokenUser } from '../../api/types'
import AlertBanner from '../../components/common/AlertBanner'
import StatusBadge from '../../components/common/StatusBadge'

export interface ChangePasswordPageProps {
  user?: Partial<TokenUser> & {
    displayName?: string
    name?: string
  }
}

// Component đổi mật khẩu xác thực qua mã token gửi về email
export default function ChangePasswordPage({ user }: ChangePasswordPageProps) {
  const [token, setToken] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [sendingToken, setSendingToken] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')

  const currentUser = user || { displayName: 'Người dùng', email: 'user@epu.edu.vn', role: 'USER' }
  const displayName = currentUser.displayName || currentUser.username || currentUser.name || ''
  const initials = displayName ? displayName.slice(0, 2).toUpperCase() : '??'

  // Gửi yêu cầu nhận mã xác thực đổi mật khẩu về email liên kết
  async function handleSendToken() {
    if (!currentUser.email) {
      setError('Tài khoản chưa có thông tin email liên kết để nhận mã xác thực.')
      return
    }
    setSendingToken(true)
    setError('')
    setMessage('')
    try {
      await authApi.forgotPassword({ email: currentUser.email })
      setMessage(`Mã xác thực đổi mật khẩu đã được gửi đến hòm thư "${currentUser.email}". Vui lòng kiểm tra email và nhập mã token bên dưới.`)
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message
      setError(msg || 'Gửi mã xác thực thất bại. Vui lòng thử lại.')
    } finally {
      setSendingToken(false)
    }
  }

  // Kiểm tra hợp lệ và gửi yêu cầu cập nhật mật khẩu mới
  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setError('')
    setMessage('')
    if (!token.trim()) return setError('Vui lòng nhập mã Token xác thực nhận từ email.')
    if (newPassword.length < 8) return setError('Mật khẩu mới phải có ít nhất 8 ký tự.')
    if (newPassword !== confirmPassword) return setError('Mật khẩu xác nhận không khớp.')

    setLoading(true)
    try {
      await authApi.resetPassword({
        token: token.trim(),
        newPassword,
      })
      setMessage('Cập nhật mật khẩu thành công! Bạn có thể sử dụng mật khẩu mới cho lần đăng nhập tiếp theo.')
      setToken('')
      setNewPassword('')
      setConfirmPassword('')
    } catch (err: unknown) {
      if (axios.isAxiosError(err)) {
        setError(err.response?.data?.message || 'Cập nhật mật khẩu thất bại. Mã Token có thể không hợp lệ hoặc đã hết hạn.')
      } else {
        setError('Cập nhật mật khẩu thất bại. Vui lòng thử lại.')
      }
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="p-6 max-w-xl bg-canvas text-ink">
      <div className="mb-6">
        <h1 className="font-bold text-ink text-lg">Đổi mật khẩu</h1>
        <p className="text-dim text-xs mt-0.5">Xác thực qua mã bảo mật Token gửi về email và cập nhật mật khẩu mới</p>
      </div>

      {/* Thẻ thông tin tài khoản hiện tại */}
      <div className="flex items-center gap-3 p-4 bg-surface border border-rule rounded-sm mb-6">
        <div className="w-10 h-10 rounded-sm bg-brand text-white font-bold flex items-center justify-center text-sm shrink-0">
          {initials}
        </div>
        <div className="min-w-0">
          <div className="text-ink font-medium text-sm truncate">{displayName}</div>
          <div className="text-faint text-xs font-mono truncate">{currentUser.email}</div>
        </div>
        <StatusBadge variant="accent" showDot={false} className="ml-auto shrink-0">
          {currentUser.role || 'USER'}
        </StatusBadge>
      </div>

      {/* Khối biểu mẫu đổi mật khẩu */}
      <div className="bg-canvas border border-rule rounded-sm p-6 space-y-4">
        <div className="p-3.5 bg-surface border border-rule rounded-sm space-y-2">
          <p className="text-xs text-dim leading-relaxed">
            Để bảo mật, hệ thống Backend yêu cầu mã xác nhận an toàn gửi về email đã đăng ký của tài khoản trước khi đổi mật khẩu:
          </p>
          <button
            type="button"
            disabled={sendingToken}
            onClick={handleSendToken}
            className="text-xs font-medium text-brand hover:underline cursor-pointer disabled:opacity-50 inline-flex items-center gap-1.5"
          >
            <svg className="w-3.5 h-3.5 text-brand shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
            </svg>
            <span>{sendingToken ? 'Đang gửi mã xác thực...' : 'Bấm vào đây để nhận mã xác thực Token qua Email'}</span>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3 pt-2">
          <div>
            <label className="block text-xs font-medium text-dim mb-1">Mã Token xác thực từ Email:</label>
            <input
              type="text"
              required
              value={token}
              onChange={(event) => setToken(event.target.value)}
              placeholder="Dán mã Token (ví dụ: e3b0c442-98fc-...)"
              className="w-full bg-canvas border border-rule rounded-sm px-3.5 py-2 text-ink text-xs font-mono focus:border-brand transition-colors"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-dim mb-1">Mật khẩu mới (tối thiểu 8 ký tự):</label>
            <input
              type="password"
              required
              minLength={8}
              value={newPassword}
              onChange={(event) => setNewPassword(event.target.value)}
              placeholder="Nhập mật khẩu mới"
              className="w-full bg-canvas border border-rule rounded-sm px-3.5 py-2 text-ink text-xs focus:border-brand transition-colors"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-dim mb-1">Xác nhận mật khẩu mới:</label>
            <input
              type="password"
              required
              minLength={8}
              value={confirmPassword}
              onChange={(event) => setConfirmPassword(event.target.value)}
              placeholder="Nhập lại mật khẩu mới"
              className="w-full bg-canvas border border-rule rounded-sm px-3.5 py-2 text-ink text-xs focus:border-brand transition-colors"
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
            disabled={loading}
            type="submit"
            className="w-full bg-brand hover:bg-brand-dim text-white font-semibold text-xs py-2.5 rounded-sm disabled:opacity-50 transition-colors cursor-pointer mt-2"
          >
            {loading ? 'Đang cập nhật...' : 'Xác nhận cập nhật mật khẩu'}
          </button>
        </form>
      </div>
    </div>
  )
}
