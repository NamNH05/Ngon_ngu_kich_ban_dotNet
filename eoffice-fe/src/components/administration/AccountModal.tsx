// Hộp thoại tạo mới hoặc chỉnh sửa thông tin đăng nhập tài khoản
import { useState } from 'react'
import type { AccountUIItem } from './TaiKhoanTab'

export interface AccountModalProps {
  account?: AccountUIItem | null
  onClose: () => void
  onSave: (form: { username?: string; email: string; role: string; password?: string }) => Promise<void> | void
}

// Form khởi tạo tài khoản và gán vai trò ban đầu
export default function AccountModal({ account, onClose, onSave }: AccountModalProps) {
  const isEdit = Boolean(account)
  const initialRole = account?.role === 'Quản trị viên' ? 'ADMIN' : account?.role || 'USER'
  const [form, setForm] = useState({
    username: account?.username || '',
    email: account?.email || '',
    role: initialRole,
    password: '',
    confirmPassword: '',
  })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  // Kiểm tra dữ liệu nhập và gọi hàm lưu tài khoản
  const handleSave = async () => {
    if (!form.email.trim()) {
      setError('Email hoặc tên tài khoản không được để trống.')
      return
    }
    if (!isEdit && !form.password) {
      setError('Vui lòng nhập mật khẩu ban đầu.')
      return
    }
    if (!isEdit && form.password !== form.confirmPassword) {
      setError('Mật khẩu xác nhận không khớp.')
      return
    }
    try {
      setLoading(true)
      setError('')
      await onSave(form)
      onClose()
    } catch (err: unknown) {
      const e = err as { response?: { status?: number; data?: { message?: string } }; message?: string }
      const status = e?.response?.status
      const msg = e?.response?.data?.message || e?.message
      if (status === 403) {
        setError(
          form.role === 'SYSTEM_ADMIN'
            ? 'Lỗi 403 (Không có quyền): Chỉ tài khoản tối cao SYSTEM_ADMIN mới có quyền tạo người dùng vai trò SYSTEM_ADMIN.'
            : 'Lỗi 403 (Không có quyền): Bạn cần đăng nhập bằng tài khoản ADMIN hoặc SYSTEM_ADMIN để tạo tài khoản mới.'
        )
      } else {
        setError(msg || 'Có lỗi xảy ra khi lưu tài khoản.')
      }
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="fixed inset-0 bg-ink/40 flex items-center justify-center z-50 p-4">
      <div className="bg-canvas border border-rule rounded-sm w-full max-w-lg overflow-hidden flex flex-col">
        <div className="flex items-center justify-between px-6 py-4 border-b border-rule shrink-0">
          <h2 className="font-display font-semibold text-ink">{isEdit ? 'Chỉnh sửa tài khoản' : 'Tạo tài khoản mới'}</h2>
          <button type="button" onClick={onClose} aria-label="Đóng hộp thoại" className="text-dim hover:text-ink cursor-pointer">
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div className="p-6 space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-dim text-xs font-medium mb-1.5">Tên đăng nhập (Username)</label>
              <input value={form.username} onChange={e => setForm(p => ({ ...p, username: e.target.value }))} placeholder="Tùy chọn (mặc định lấy theo email)" className="w-full bg-surface border border-rule rounded-sm px-3.5 py-2 text-xs text-ink focus:border-brand" />
            </div>
            <div>
              <label className="block text-dim text-xs font-medium mb-1.5">Email tài khoản <span className="text-bad">*</span></label>
              <input disabled={isEdit} type="email" value={form.email} onChange={e => setForm(p => ({ ...p, email: e.target.value }))} placeholder="nguyenvana@epu.edu.vn" className="w-full bg-surface border border-rule rounded-sm px-3.5 py-2 text-xs text-ink focus:border-brand disabled:opacity-50" />
            </div>
          </div>
          <div>
            <label className="block text-dim text-xs font-medium mb-1.5">Vai trò hệ thống <span className="text-bad">*</span></label>
            <select value={form.role} onChange={e => setForm(p => ({ ...p, role: e.target.value }))} className="w-full bg-surface border border-rule rounded-sm px-3.5 py-2 text-xs text-ink focus:border-brand">
              <option value="USER">Người dùng (USER)</option>
              <option value="CLERK">Cán bộ văn thư (CLERK)</option>
              <option value="REVIEWER">Chuyên viên thẩm định (REVIEWER)</option>
              <option value="LEADER">Lãnh đạo phê duyệt (LEADER)</option>
              <option value="ADMIN">Quản trị viên (ADMIN)</option>
              <option value="SYSTEM_ADMIN">Quản trị hệ thống (SYSTEM_ADMIN)</option>
            </select>
          </div>
          {!isEdit && (
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-dim text-xs font-medium mb-1.5">Mật khẩu ban đầu <span className="text-bad">*</span></label>
                <input type="password" value={form.password} onChange={e => setForm(p => ({ ...p, password: e.target.value }))} placeholder="Ít nhất 6-8 ký tự" className="w-full bg-surface border border-rule rounded-sm px-3.5 py-2 text-xs text-ink focus:border-brand" />
              </div>
              <div>
                <label className="block text-dim text-xs font-medium mb-1.5">Xác nhận mật khẩu <span className="text-bad">*</span></label>
                <input type="password" value={form.confirmPassword} onChange={e => setForm(p => ({ ...p, confirmPassword: e.target.value }))} placeholder="Nhập lại mật khẩu" className="w-full bg-surface border border-rule rounded-sm px-3.5 py-2 text-xs text-ink focus:border-brand" />
              </div>
            </div>
          )}
          <div className="p-3 rounded-sm bg-surface border border-rule text-dim text-xs leading-relaxed">
            <em>Lưu ý:</em> API khởi tạo tài khoản <code className="text-brand">POST /admin/users</code> chỉ tạo thông tin đăng nhập. Thông tin lý lịch cán bộ (Họ tên, CCCD, Ngày sinh...) sẽ do chính cán bộ tự hoàn thiện khi đăng nhập lần đầu qua mục <strong>Hồ sơ cá nhân (PUT /profile/me)</strong>.
          </div>
          {error && (
            <div className="p-2.5 rounded-sm bg-bad/5 border border-bad/30 text-bad text-xs">
              {error}
            </div>
          )}
        </div>

        <div className="flex gap-2 px-6 py-4 border-t border-rule shrink-0">
          <button type="button" disabled={loading} onClick={handleSave} className="flex-1 bg-brand hover:bg-brand-dim disabled:opacity-50 text-white text-xs font-medium py-2 rounded-sm transition-colors cursor-pointer">
            {loading ? 'Đang xử lý...' : (isEdit ? 'Lưu thay đổi' : 'Tạo tài khoản')}
          </button>
          <button type="button" disabled={loading} onClick={onClose} className="px-4 py-2 bg-surface border border-rule text-dim text-xs rounded-sm hover:text-ink cursor-pointer">Hủy</button>
        </div>
      </div>
    </div>
  )
}
export { AccountModal }

