// Hộp thoại chỉnh sửa thông tin đăng nhập, vai trò và trạng thái tài khoản
import { useState, useEffect } from 'react'
import adminApi from '../../api/admin.api'
import type { AdminUser, UpdateAdminUserRequest } from '../../api/types'

interface AdminUserEditModalProps {
  user: AdminUser
  isOpen: boolean
  onClose: () => void
  onSuccess: (message: string) => void
}

// Form cập nhật email, vai trò, trạng thái và đặt lại mật khẩu
export default function AdminUserEditModal({
  user,
  isOpen,
  onClose,
  onSuccess,
}: AdminUserEditModalProps) {
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [editForm, setEditForm] = useState<{
    email: string
    role: AdminUser['role']
    mustChangePassword: boolean
    userStatusCd: string
    newPassword?: string
  }>({
    email: user.email || '',
    role: user.role || 'USER',
    mustChangePassword: Boolean(user.mustChangePassword),
    userStatusCd: user.userStatusCd || 'ACTIVE',
    newPassword: '',
  })

  useEffect(() => {
    if (isOpen) {
      setEditForm({
        email: user.email || '',
        role: user.role || 'USER',
        mustChangePassword: Boolean(user.mustChangePassword),
        userStatusCd: user.userStatusCd || 'ACTIVE',
        newPassword: '',
      })
      setError('')
    }
  }, [isOpen, user])

  if (!isOpen) return null

  // Gửi các thay đổi tài khoản, vai trò và trạng thái lên backend
  const handleSave = async () => {
    setSubmitting(true)
    setError('')
    try {
      const updatePayload: UpdateAdminUserRequest = {
        username: user.username,
        email: editForm.email.trim(),
        role: editForm.role,
        mustChangePassword: Boolean(editForm.mustChangePassword),
        ...(editForm.newPassword?.trim() ? { password: editForm.newPassword.trim() } : {}),
      }
      await adminApi.updateUser(user.id, updatePayload)
      if (editForm.role && editForm.role !== user.role) {
        await adminApi.updateUserRole(user.id, { role: editForm.role })
      }
      if (editForm.userStatusCd && editForm.userStatusCd !== user.userStatusCd) {
        if (editForm.userStatusCd === 'LOCKED') {
          await adminApi.lockUser(user.id)
        } else if (editForm.userStatusCd === 'DISABLED') {
          await adminApi.banUser(user.id)
        } else if (editForm.userStatusCd === 'ACTIVE') {
          if (user.userStatusCd === 'LOCKED') {
            await adminApi.unlockUser(user.id)
          } else {
            await adminApi.activateUser(user.id)
          }
        }
      }
      onSuccess('Đã cập nhật thông tin tài khoản người dùng thành công!')
      onClose()
    } catch {
      setError('Thao tác thất bại. Vui lòng kiểm tra lại quyền hạn hoặc thông tin nhập vào.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="fixed inset-0 bg-ink/40 flex items-center justify-center z-50 p-4">
      <div className="bg-canvas border border-rule rounded-sm w-full max-w-lg max-h-[90vh] overflow-hidden flex flex-col">
        <div className="flex items-center justify-between px-6 py-4 border-b border-rule shrink-0">
          <div>
            <h3 className="font-display font-semibold text-ink text-sm tabular-nums">Chỉnh sửa tài khoản #{user.id}</h3>
            <p className="text-xs text-dim">Cập nhật thông tin đăng nhập, vai trò và trạng thái tài khoản</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng hộp thoại"
            className="text-dim hover:text-ink cursor-pointer p-1 text-xs font-medium"
          >
            Đóng
          </button>
        </div>

        <div className="p-6 space-y-4 text-xs overflow-y-auto flex-1">
          {error && (
            <div className="p-3 rounded-sm bg-bad/5 border border-bad/30 text-bad text-xs">
              {error}
            </div>
          )}

          <div className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-dim font-medium mb-1">Email hệ thống:</label>
                <input
                  type="email"
                  value={editForm.email}
                  onChange={(e) => setEditForm((p) => ({ ...p, email: e.target.value }))}
                  className="w-full bg-surface border border-rule rounded-sm px-3 py-2 text-ink focus:border-brand"
                />
              </div>
              <div>
                <label className="block text-dim font-medium mb-1">Vai trò hệ thống (Role):</label>
                <select
                  value={editForm.role}
                  onChange={(e) => setEditForm((p) => ({ ...p, role: e.target.value as AdminUser['role'] }))}
                  className="w-full bg-surface border border-rule rounded-sm px-3 py-2 text-ink focus:border-brand"
                >
                  <option value="USER">USER (Người dùng)</option>
                  <option value="CLERK">CLERK (Cán bộ văn thư)</option>
                  <option value="REVIEWER">REVIEWER (Chuyên viên thẩm định)</option>
                  <option value="LEADER">LEADER (Lãnh đạo phê duyệt)</option>
                  <option value="ADMIN">ADMIN (Quản trị viên)</option>
                  <option value="SYSTEM_ADMIN">SYSTEM_ADMIN (Quản trị hệ thống)</option>
                </select>
              </div>
              <div>
                <label className="block text-dim font-medium mb-1">Trạng thái tài khoản:</label>
                <select
                  value={editForm.userStatusCd}
                  onChange={(e) => setEditForm((p) => ({ ...p, userStatusCd: e.target.value }))}
                  className="w-full bg-surface border border-rule rounded-sm px-3 py-2 text-ink focus:border-brand"
                >
                  <option value="ACTIVE">ACTIVE (Đang hoạt động)</option>
                  <option value="LOCKED">LOCKED (Tạm khóa)</option>
                  <option value="DISABLED">DISABLED (Vô hiệu hóa)</option>
                </select>
              </div>
              <div>
                <label className="block text-dim font-medium mb-1">Đặt lại mật khẩu mới (tùy chọn):</label>
                <input
                  type="password"
                  placeholder="Để trống nếu không đổi"
                  value={editForm.newPassword || ''}
                  onChange={(e) => setEditForm((p) => ({ ...p, newPassword: e.target.value }))}
                  className="w-full bg-surface border border-rule rounded-sm px-3 py-2 text-ink focus:border-brand"
                />
              </div>
              <div className="flex items-center sm:col-span-2 pt-1">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={editForm.mustChangePassword}
                    onChange={(e) => setEditForm((p) => ({ ...p, mustChangePassword: e.target.checked }))}
                    className="rounded-sm text-brand"
                  />
                  <span className="text-dim">Bắt buộc người dùng đổi mật khẩu khi đăng nhập</span>
                </label>
              </div>
            </div>
          </div>

          <div className="p-3 rounded-sm bg-surface border border-rule text-dim text-xs leading-relaxed flex items-start gap-2">
            <svg className="w-4 h-4 text-brand shrink-0 mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <span>
              Lưu ý: Thông tin lý lịch cán bộ (Họ tên, CCCD, Ngày sinh, Bằng cấp...) được hiển thị bên dưới trang chi tiết và do chính cán bộ tự cập nhật qua mục <strong>Hồ sơ cá nhân (PUT /profile/me)</strong>.
            </span>
          </div>
        </div>

        <div className="flex gap-2 px-6 py-4 border-t border-rule shrink-0 bg-surface">
          <button
            type="button"
            disabled={submitting}
            onClick={handleSave}
            className="flex-1 bg-brand hover:bg-brand-dim text-white text-xs font-medium py-2.5 rounded-sm cursor-pointer transition-colors disabled:opacity-50"
          >
            {submitting ? 'Đang lưu...' : 'Lưu tất cả thay đổi'}
          </button>
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2.5 bg-canvas border border-rule text-dim text-xs rounded-sm hover:text-ink cursor-pointer"
          >
            Hủy
          </button>
        </div>
      </div>
    </div>
  )
}

