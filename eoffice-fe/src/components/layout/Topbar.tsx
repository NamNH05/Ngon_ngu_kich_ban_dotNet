// Thanh tiêu đề trên cùng hiển thị tên trang, tìm kiếm nhanh và thông tin người dùng
import { Link } from 'react-router-dom'
import { useAuthStore } from '../../store/authStore'
import { ROUTES } from '../../constants/routes'

interface TopbarProps {
  title?: string
  onToggleSidebar?: () => void
}

// Render thanh Topbar tối giản theo chuẩn Swiss Minimalism
export default function Topbar({ title, onToggleSidebar }: TopbarProps) {
  const user = useAuthStore((s) => s.user)

  const displayName =
    user?.fullName ||
    user?.displayName ||
    user?.name ||
    user?.username ||
    'Quản trị viên'

  // Tạo chữ viết tắt đại diện từ tên hiển thị của người dùng
  const initials = (() => {
    const trimmed = displayName.trim()
    const words = trimmed.split(/\s+/)
    if (words.length >= 2) {
      return (words[0][0] + words[words.length - 1][0]).toUpperCase()
    }
    return trimmed.slice(0, 2).toUpperCase() || 'AD'
  })()

  return (
    <header className="h-16 bg-canvas border-b border-rule px-6 flex items-center justify-between flex-shrink-0 select-none">
      <div className="flex items-center gap-4">
        {onToggleSidebar && (
          <button
            onClick={onToggleSidebar}
            type="button"
            className="p-2 rounded-sm text-dim hover:text-ink hover:bg-surface transition-colors cursor-pointer"
            title="Ẩn/Hiện Menu"
            aria-label="Ẩn/Hiện Menu"
          >
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
            </svg>
          </button>
        )}
        <div>
          <h2 className="text-base font-semibold text-ink leading-none">
            {title || 'Hệ thống Quản lý Văn bản Điện tử'}
          </h2>
          <span className="text-[11px] text-faint">Trường Đại học Điện Lực</span>
        </div>
      </div>

      <div className="flex items-center gap-3">
        {/* Liên kết tìm kiếm nhanh tới trang tra cứu */}
        <Link
          to={ROUTES.traCuu}
          aria-label="Tra cứu văn bản"
          className="hidden md:flex items-center gap-2 px-3 py-1.5 rounded-sm bg-surface border border-rule text-dim hover:text-ink hover:border-muted-icon text-xs transition-colors"
        >
          <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
          <span>Tìm kiếm văn bản...</span>
          <kbd className="px-1.5 py-0.5 rounded-sm bg-canvas border border-rule text-[10px] text-faint font-mono">Ctrl+K</kbd>
        </Link>

        {/* Huy hiệu thông tin người dùng */}
        <Link
          to={ROUTES.profile}
          className="flex items-center gap-2 pl-3 border-l border-rule hover:opacity-85 transition-opacity"
          title="Trang cá nhân"
          aria-label="Xem trang cá nhân"
        >
          <div className="relative w-8 h-8 rounded-sm bg-brand/10 border border-brand/30 text-brand flex items-center justify-center font-bold text-xs overflow-hidden">
            {user?.avatarUrl ? (
              <img src={user.avatarUrl} alt={displayName} className="w-full h-full object-cover" />
            ) : (
              <span>{initials}</span>
            )}
            {user && user.profileCompleted === false && (
              <span className="absolute -top-0.5 -right-0.5 w-2 h-2 bg-warn rounded-full border border-canvas" title="Hồ sơ chưa hoàn thiện" />
            )}
          </div>
          <div className="hidden lg:flex flex-col text-left">
            <span className="text-xs font-medium text-ink leading-tight">
              {displayName}
            </span>
            {user && user.profileCompleted === false && (
              <span className="text-[10px] text-warn font-medium leading-none">Chưa hoàn thiện HS</span>
            )}
          </div>
        </Link>
      </div>
    </header>
  )
}
