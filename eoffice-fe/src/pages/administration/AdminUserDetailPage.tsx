// Trang chi tiết tài khoản, hồ sơ cán bộ và quyết định bổ nhiệm
import { useEffect, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import adminApi from '../../api/admin.api'
import type { AdminUser } from '../../api/types'
import ConfirmModal from '../../components/common/ConfirmModal'
import StatusBadge from '../../components/common/StatusBadge'
import { toast } from '../../components/common/toast'
import { ROUTES } from '../../constants/routes'
import PositionAssignmentsSection from '../../components/administration/PositionAssignmentsSection'
import AdminUserEditModal from '../../components/administration/AdminUserEditModal'

interface AdminUserDetailPageProps {
  userId?: number
  embedded?: boolean
}

// Component hiển thị chi tiết người dùng cho quản trị viên
export default function AdminUserDetailPage({ userId, embedded = false }: AdminUserDetailPageProps) {
  const params = useParams()
  const navigate = useNavigate()
  const id = userId !== undefined ? String(userId) : params.id ?? ''
  const [user, setUser] = useState<AdminUser | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [actionLoading, setActionLoading] = useState(false)
  const [showEditModal, setShowEditModal] = useState(false)
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false)

  // Tải chi tiết thông tin người dùng theo ID
  const loadUser = (uid: number) => {
    setLoading(true)
    setError('')
    adminApi
      .getUser(uid)
      .then(setUser)
      .catch(() => setError('Không thể tải chi tiết người dùng.'))
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    const uid = Number(id)
    if (!Number.isFinite(uid)) {
      setError('ID người dùng không hợp lệ.')
      setLoading(false)
      return
    }
    loadUser(uid)
  }, [id])

  // Thực thi thao tác quản trị (khóa, mở khóa, đổi vai trò, xóa mềm, khôi phục)
  const handleAction = async (actionFn: () => Promise<unknown>, successText: string) => {
    setActionLoading(true)
    setError('')
    try {
      await actionFn()
      toast.success(successText)
      const uid = Number(id)
      if (Number.isFinite(uid)) loadUser(uid)
    } catch {
      toast.error('Thao tác thất bại. Vui lòng kiểm tra lại quyền hạn.')
    } finally {
      setActionLoading(false)
    }
  }

  if (loading) {
    return (
      <div className="p-6">
        <div className="bg-canvas border border-rule rounded-sm p-8 text-center text-faint text-xs">
          Đang tải chi tiết người dùng #{id}...
        </div>
      </div>
    )
  }

  if (error && !user) {
    return (
      <div className="p-6 space-y-3">
        <button
          type="button"
          onClick={() => navigate(ROUTES.quanTri)}
          className="text-dim hover:text-ink text-xs inline-flex items-center gap-1.5 cursor-pointer"
        >
          Quay lại danh sách quản trị
        </button>
        <div className="p-4 rounded-sm bg-bad/5 border border-bad/30 text-bad text-xs">{error}</div>
      </div>
    )
  }

  if (!user) return null

  const isLocked = user.userStatusCd === 'LOCKED'
  const isDisabled = user.userStatusCd === 'DISABLED'
  const isDeleted = user.deleted

  return (
    <div className={embedded ? 'space-y-4' : 'p-6 space-y-5'}>
      {!embedded && (
        <div>
          <button
            type="button"
            onClick={() => navigate(-1)}
            aria-label="Quay lại quản trị"
            className="inline-flex items-center gap-1.5 text-dim hover:text-ink text-xs font-medium cursor-pointer transition-colors mb-3"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M10 19l-7-7m0 0l7-7m-7 7h18" />
            </svg>
            Quay lại quản trị
          </button>
        </div>
      )}

      {/* Phần đầu thông tin và thao tác nhanh */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-canvas border border-rule rounded-sm p-5">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-sm bg-brand/5 border border-brand/30 flex items-center justify-center text-brand font-bold text-xl shrink-0">
            {(user.fullName || user.username || 'U').slice(0, 2).toUpperCase()}
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="font-display font-bold text-ink text-lg">{user.fullName || user.username}</h1>
              <span className="font-mono tabular-nums text-xs bg-surface border border-rule px-2 py-0.5 rounded-sm text-dim">
                ID: #{user.id}
              </span>
            </div>
            <p className="text-dim text-xs mt-0.5 font-mono">{user.email || user.contactEmail || 'Chưa cập nhật email'}</p>
            <div className="flex flex-wrap items-center gap-2 mt-2">
              <StatusBadge variant="accent" showDot={false}>{user.role}</StatusBadge>
              <StatusBadge variant={isDeleted || isDisabled ? 'bad' : isLocked ? 'warn' : 'ok'}>
                {isDeleted
                  ? 'Đã xóa mềm'
                  : isLocked
                  ? 'Bị khóa (LOCKED)'
                  : isDisabled
                  ? 'Vô hiệu hóa (DISABLED)'
                  : 'Đang hoạt động (ACTIVE)'}
              </StatusBadge>
              {user.profileCompleted && (
                <StatusBadge variant="ok" showDot={false}>Đã hoàn thiện hồ sơ</StatusBadge>
              )}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 pt-2 sm:pt-0 border-t sm:border-t-0 border-rule">
          {isDeleted ? (
            <button
              type="button"
              disabled={actionLoading}
              onClick={() => void handleAction(() => adminApi.restoreUser(user.id), 'Đã khôi phục tài khoản thành công!')}
              className="bg-ok hover:bg-ok-dim text-white text-xs font-medium px-3.5 py-2 rounded-sm cursor-pointer transition-colors disabled:opacity-50"
            >
              Khôi phục tài khoản
            </button>
          ) : (
            <>
              <select
                disabled={actionLoading}
                value={user.role}
                onChange={(e) =>
                  void handleAction(
                    () => adminApi.updateUserRole(user.id, { role: e.target.value as AdminUser['role'] }),
                    `Đã đổi vai trò sang ${e.target.value} thành công!`
                  )
                }
                className="bg-surface border border-rule rounded-sm px-2.5 py-1.5 text-xs text-ink focus:border-brand font-medium cursor-pointer"
                title="Thay đổi vai trò (role)"
              >
                <option value="USER">Role: USER</option>
                <option value="CLERK">Role: CLERK</option>
                <option value="REVIEWER">Role: REVIEWER</option>
                <option value="LEADER">Role: LEADER</option>
                <option value="ADMIN">Role: ADMIN</option>
                <option value="SYSTEM_ADMIN">Role: SYSTEM_ADMIN</option>
              </select>

              {isLocked ? (
                <button
                  type="button"
                  disabled={actionLoading}
                  onClick={() => void handleAction(() => adminApi.unlockUser(user.id), 'Đã mở khóa tài khoản.')}
                  className="bg-ok hover:bg-ok-dim text-white text-xs font-medium px-3 py-1.5 rounded-sm cursor-pointer transition-colors disabled:opacity-50"
                >
                  Mở khóa
                </button>
              ) : (
                <button
                  type="button"
                  disabled={actionLoading}
                  onClick={() => void handleAction(() => adminApi.lockUser(user.id), 'Đã khóa tài khoản.')}
                  className="bg-surface border border-rule text-warn text-xs font-medium px-3 py-1.5 rounded-sm cursor-pointer hover:border-warn transition-colors disabled:opacity-50"
                >
                  Khóa
                </button>
              )}

              {isDisabled ? (
                <button
                  type="button"
                  disabled={actionLoading}
                  onClick={() => void handleAction(() => adminApi.activateUser(user.id), 'Đã kích hoạt lại tài khoản.')}
                  className="bg-ok hover:bg-ok-dim text-white text-xs font-medium px-3 py-1.5 rounded-sm cursor-pointer transition-colors disabled:opacity-50"
                >
                  Kích hoạt
                </button>
              ) : (
                <button
                  type="button"
                  disabled={actionLoading}
                  onClick={() => void handleAction(() => adminApi.banUser(user.id), 'Đã vô hiệu hóa tài khoản.')}
                  className="bg-surface border border-rule text-bad text-xs font-medium px-3 py-1.5 rounded-sm cursor-pointer hover:border-bad transition-colors disabled:opacity-50"
                >
                  Vô hiệu hóa
                </button>
              )}

              <button
                type="button"
                disabled={actionLoading}
                onClick={() => setShowEditModal(true)}
                className="bg-surface border border-rule text-ink hover:border-brand text-xs font-medium px-3 py-1.5 rounded-sm cursor-pointer transition-colors disabled:opacity-50"
              >
                Sửa thông tin
              </button>

              <button
                type="button"
                disabled={actionLoading}
                onClick={() => setConfirmDeleteOpen(true)}
                className="bg-surface border border-bad/30 text-bad hover:bg-bad/5 text-xs font-medium px-3 py-1.5 rounded-sm cursor-pointer transition-colors disabled:opacity-50"
              >
                Xóa tài khoản
              </button>
            </>
          )}
        </div>
      </div>

      {error && <div className="p-3 rounded-sm bg-bad/5 border border-bad/30 text-bad text-xs">{error}</div>}

      {/* Thông tin tài khoản và hồ sơ cán bộ */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <section className="bg-canvas border border-rule rounded-sm p-5 space-y-4">
          <div className="flex items-center gap-2 border-b border-rule pb-3">
            <h2 className="text-ink font-semibold text-sm">Thông tin Tài khoản (user_logins)</h2>
          </div>
          <div className="grid grid-cols-2 gap-3 text-xs">
            <div className="bg-surface border border-rule rounded-sm p-3">
              <div className="text-xs text-dim font-medium">Tên đăng nhập</div>
              <div className="text-ink font-medium mt-1 font-mono">{user.username}</div>
            </div>
            <div className="bg-surface border border-rule rounded-sm p-3">
              <div className="text-xs text-dim font-medium">Email hệ thống</div>
              <div className="text-ink font-medium mt-1 truncate">{user.email || '—'}</div>
            </div>
            <div className="bg-surface border border-rule rounded-sm p-3">
              <div className="text-xs text-dim font-medium">Vai trò hệ thống</div>
              <div className="text-ink font-medium mt-1">{user.role}</div>
            </div>
            <div className="bg-surface border border-rule rounded-sm p-3">
              <div className="text-xs text-dim font-medium">Trạng thái tài khoản</div>
              <div className="text-ink font-medium mt-1">{user.userStatusCd}</div>
            </div>
            <div className="bg-surface border border-rule rounded-sm p-3">
              <div className="text-xs text-dim font-medium">Bắt buộc đổi mật khẩu</div>
              <div className="text-ink font-medium mt-1">{user.mustChangePassword ? 'Có (bắt buộc)' : 'Không'}</div>
            </div>
            <div className="bg-surface border border-rule rounded-sm p-3">
              <div className="text-xs text-dim font-medium">Đăng nhập gần nhất</div>
              <div className="text-ink font-medium mt-1 tabular-nums">{user.lastLoginAt || 'Chưa đăng nhập'}</div>
            </div>
          </div>
        </section>

        <section className="bg-canvas border border-rule rounded-sm p-5 space-y-4">
          <div className="flex items-center gap-2 border-b border-rule pb-3">
            <h2 className="text-ink font-semibold text-sm">Hồ sơ Cán bộ (user_infos)</h2>
          </div>
          <div className="grid grid-cols-2 gap-3 text-xs">
            <div className="bg-surface border border-rule rounded-sm p-3">
              <div className="text-xs text-dim font-medium">Họ và tên</div>
              <div className="text-ink font-semibold mt-1">{user.fullName || '—'}</div>
            </div>
            <div className="bg-surface border border-rule rounded-sm p-3">
              <div className="text-xs text-dim font-medium">Mã cán bộ</div>
              <div className="text-ink font-medium mt-1 font-mono tabular-nums">{user.employeeCode || '—'}</div>
            </div>
            <div className="bg-surface border border-rule rounded-sm p-3">
              <div className="text-xs text-dim font-medium">Số CCCD / CMND</div>
              <div className="text-ink font-medium mt-1 font-mono tabular-nums">{user.nationalIdNumber || '—'}</div>
            </div>
            <div className="bg-surface border border-rule rounded-sm p-3">
              <div className="text-xs text-dim font-medium">Ngày sinh / Giới tính</div>
              <div className="text-ink font-medium mt-1 tabular-nums">
                {user.dateOfBirth || '—'} {user.gender ? `(${user.gender})` : ''}
              </div>
            </div>
            <div className="bg-surface border border-rule rounded-sm p-3">
              <div className="text-xs text-dim font-medium">Số điện thoại liên hệ</div>
              <div className="text-ink font-medium mt-1 font-mono tabular-nums">{user.contactPhone || '—'}</div>
            </div>
            <div className="bg-surface border border-rule rounded-sm p-3">
              <div className="text-xs text-dim font-medium">Email liên hệ riêng</div>
              <div className="text-ink font-medium mt-1 truncate">{user.contactEmail || '—'}</div>
            </div>
            <div className="bg-surface border border-rule rounded-sm p-3">
              <div className="text-xs text-dim font-medium">Học hàm / Học vị</div>
              <div className="text-ink font-medium mt-1">
                {[user.academicTitle, user.academicDegree].filter(Boolean).join(' - ') || '—'}
              </div>
            </div>
            <div className="bg-surface border border-rule rounded-sm p-3">
              <div className="text-xs text-dim font-medium">Tình trạng công tác</div>
              <div className="text-ink font-medium mt-1">{user.employmentStatusCd || 'WORKING'}</div>
            </div>
            <div className="bg-surface border border-rule rounded-sm p-3">
              <div className="text-xs text-dim font-medium">Ngày vào trường / cơ quan</div>
              <div className="text-ink font-medium mt-1 tabular-nums">{user.joinOrgDate || '—'}</div>
            </div>
            <div className="bg-surface border border-rule rounded-sm p-3">
              <div className="text-xs text-dim font-medium">Ngày vào Đảng</div>
              <div className="text-ink font-medium mt-1 tabular-nums">{user.partyMembershipDate || '—'}</div>
            </div>
            <div className="bg-surface border border-rule rounded-sm p-3 col-span-2">
              <div className="text-xs text-dim font-medium">Địa chỉ cư trú</div>
              <div className="text-ink font-medium mt-1">{user.address || '—'}</div>
            </div>
          </div>
        </section>
      </div>

      {/* Quyết định bổ nhiệm chức vụ */}
      <PositionAssignmentsSection
        userLoginId={user.id}
        username={user.username}
        userFullName={user.fullName}
      />

      {/* Hộp thoại chỉnh sửa tài khoản */}
      <AdminUserEditModal
        user={user}
        isOpen={showEditModal}
        onClose={() => setShowEditModal(false)}
        onSuccess={(msg) => {
          toast.success(msg)
          const uid = Number(id)
          if (Number.isFinite(uid)) loadUser(uid)
        }}
      />

      {/* Hộp thoại xác nhận xóa mềm tài khoản */}
      <ConfirmModal
        open={confirmDeleteOpen}
        title="Xác nhận xóa tài khoản"
        content={`Bạn có chắc chắn muốn xóa mềm tài khoản "${user.fullName || user.username}" (#${user.id}) không? Tài khoản sẽ bị đặt cờ đã xóa và thu hồi token đăng nhập.`}
        confirmText="Xác nhận xóa"
        cancelText="Hủy"
        variant="danger"
        loading={actionLoading}
        onConfirm={async () => {
          await handleAction(() => adminApi.deleteUser(user.id), 'Đã xóa mềm tài khoản thành công!')
          setConfirmDeleteOpen(false)
        }}
        onCancel={() => setConfirmDeleteOpen(false)}
      />
    </div>
  )
}
