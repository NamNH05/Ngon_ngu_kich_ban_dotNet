// Trang hồ sơ cá nhân & tài khoản cán bộ theo chuẩn Swiss Minimalism
import type { TokenUser } from '../../api/types'
import AlertBanner from '../../components/common/AlertBanner'
import StatusBadge from '../../components/common/StatusBadge'

export interface ProfilePageProps {
  user: Partial<TokenUser> & {
    displayName?: string
    name?: string
    avatarUrl?: string
  }
  onChangePassword?: () => void
}

// Tập hợp nhãn trường có giá trị số/ngày cần canh thẳng cột bằng tabular-nums
const TABULAR_LABELS = new Set([
  'Mã định danh cán bộ',
  'Số CCCD / CMND',
  'Ngày sinh',
  'Số điện thoại liên hệ',
  'Ngày vào cơ quan',
  'Ngày kết nạp Đảng',
])

// Component hiển thị thông tin hồ sơ nhân sự và trạng thái tài khoản
export default function ProfilePage({ user, onChangePassword }: ProfilePageProps) {
  const displayName = user.fullName || user.displayName || user.username || user.name || 'Người dùng'
  const initials = displayName ? displayName.slice(0, 2).toUpperCase() : 'ND'
  const isCompleted = Boolean(user.profileCompleted)

  // Kích hoạt sự kiện mở modal cập nhật thông tin hồ sơ cán bộ
  const handleOpenCompleteModal = () => {
    window.dispatchEvent(
      new CustomEvent('open-complete-profile-modal', {
        detail: { manual: true },
      }),
    )
  }

  const identityFields = [
    ['Họ và tên cán bộ', user.fullName || displayName],
    ['Tên đăng nhập', user.username || '—'],
    ['Mã định danh cán bộ', user.employeeCode || '—'],
    ['Số CCCD / CMND', user.nationalIdNumber || '—'],
    ['Ngày sinh', user.dateOfBirth || '—'],
    ['Giới tính', user.gender || '—'],
  ]

  const contactFields = [
    ['Số điện thoại liên hệ', user.contactPhone || '—'],
    ['Email liên hệ', user.contactEmail || user.email || '—'],
    ['Địa chỉ thường trú', user.address || '—'],
  ]

  const orgFields = [
    ['Vai trò hệ thống', user.role || 'USER'],
    ['Học hàm / Chức danh', user.academicTitle || '—'],
    ['Học vị cao nhất', user.academicDegree || '—'],
    ['Ngày vào cơ quan', user.joinOrgDate || '—'],
    ['Ngày kết nạp Đảng', user.partyMembershipDate || '—'],
    ['Trạng thái nhân sự', user.employmentStatusCd || 'ACTIVE'],
  ]

  return (
    <div className="p-6 max-w-4xl space-y-6 bg-canvas text-ink">
      {/* Tiêu đề trang và nhóm nút hành động */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="font-bold text-ink text-xl">Hồ sơ cá nhân & Tài khoản</h1>
          <p className="text-dim text-xs mt-0.5">
            Quản lý thông tin hồ sơ nhân sự, thông tin định danh và bảo mật tài khoản
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleOpenCompleteModal}
            className="px-3.5 py-2 rounded-sm bg-brand hover:bg-brand-dim text-white text-xs font-medium transition-colors flex items-center gap-1.5 cursor-pointer"
          >
            <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
            </svg>
            <span>{isCompleted ? 'Cập nhật hồ sơ' : 'Hoàn thiện hồ sơ ngay'}</span>
          </button>
          {onChangePassword && (
            <button
              type="button"
              onClick={onChangePassword}
              className="px-3.5 py-2 rounded-sm bg-surface hover:bg-surface-dim border border-rule text-dim hover:text-ink text-xs font-medium transition-colors cursor-pointer"
            >
              Đổi mật khẩu
            </button>
          )}
        </div>
      </div>

      {/* Thông báo trạng thái hoàn thiện hồ sơ */}
      {!isCompleted ? (
        <AlertBanner
          variant="warn"
          title="Hồ sơ cán bộ chưa hoàn thiện (PROFILE_INCOMPLETE)"
          action={
            <button
              type="button"
              onClick={handleOpenCompleteModal}
              className="px-3 py-1.5 rounded-sm bg-brand hover:bg-brand-dim text-white font-semibold text-xs transition-colors shrink-0 cursor-pointer"
            >
              Hoàn thiện ngay
            </button>
          }
        >
          Bạn chưa bổ sung đầy đủ thông tin định danh cán bộ (Họ tên, CCCD, Số điện thoại...). Các nghiệp vụ phê duyệt và ban hành văn bản sẽ bị từ chối cho đến khi hồ sơ được hoàn tất.
        </AlertBanner>
      ) : (
        <AlertBanner variant="ok" title="Hồ sơ đã được hoàn thiện đầy đủ.">
          Bạn có toàn quyền sử dụng mọi chức năng văn bản và luồng công việc theo phân quyền vai trò.
        </AlertBanner>
      )}

      {/* Thẻ thông tin hồ sơ chính */}
      <div className="bg-canvas border border-rule rounded-sm p-6 space-y-6">
        {/* Phần tóm tắt ảnh đại diện và trạng thái tài khoản */}
        <div className="flex flex-col sm:flex-row sm:items-center gap-5 pb-6 border-b border-rule">
          <div className="w-16 h-16 rounded-sm bg-surface border border-rule text-brand font-bold flex items-center justify-center text-2xl overflow-hidden shrink-0">
            {user.avatarUrl ? (
              <img src={user.avatarUrl} alt="" className="w-full h-full object-cover" />
            ) : (
              initials
            )}
          </div>
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-ink font-bold text-lg">{displayName}</h2>
              <StatusBadge variant={isCompleted ? 'ok' : 'bad'}>
                {isCompleted ? 'Đã hoàn thiện' : 'Chưa hoàn thiện'}
              </StatusBadge>
            </div>
            <div className="text-dim text-xs font-mono">{user.email}</div>
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <StatusBadge variant="accent" showDot={false}>
                Vai trò: {user.role || 'USER'}
              </StatusBadge>
              {user.employeeCode && (
                <StatusBadge variant="neutral" showDot={false} className="tabular-nums font-mono">
                  Mã CB: {user.employeeCode}
                </StatusBadge>
              )}
            </div>
          </div>
        </div>

        {/* Mục 1: Thông tin định danh cá nhân */}
        <div>
          <h3 className="text-xs font-semibold text-dim mb-3">1. Thông tin định danh cá nhân</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {identityFields.map(([label, value]) => (
              <div key={label} className="p-3 bg-surface border border-rule rounded-sm">
                <div className="text-faint text-xs mb-0.5">{label}</div>
                <div className={`text-ink text-xs font-medium ${TABULAR_LABELS.has(label) ? 'tabular-nums' : ''}`}>
                  {value}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Mục 2: Thông tin liên hệ và cư trú */}
        <div>
          <h3 className="text-xs font-semibold text-dim mb-3">2. Thông tin liên hệ & Cư trú</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {contactFields.map(([label, value]) => (
              <div key={label} className="p-3 bg-surface border border-rule rounded-sm">
                <div className="text-faint text-xs mb-0.5">{label}</div>
                <div className={`text-ink text-xs font-medium ${TABULAR_LABELS.has(label) ? 'tabular-nums' : ''}`}>
                  {value}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Mục 3: Chức danh, học vị và công tác */}
        <div>
          <h3 className="text-xs font-semibold text-dim mb-3">3. Chức danh, Học vị & Công tác</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {orgFields.map(([label, value]) => (
              <div key={label} className="p-3 bg-surface border border-rule rounded-sm">
                <div className="text-faint text-xs mb-0.5">{label}</div>
                <div className={`text-ink text-xs font-medium ${TABULAR_LABELS.has(label) ? 'tabular-nums' : ''}`}>
                  {value}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
