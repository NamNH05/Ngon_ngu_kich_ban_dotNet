import React, { useEffect, useState, useCallback } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useAuthStore } from '../../store/authStore'
import { ROUTES } from '../../constants/routes'
import documentsApi from '../../api/documents.api'
import { authApi } from '../../api/auth'
import type { TokenUser } from '../../api/types'
import { Role } from '../../constants/roles'
import { DOCUMENT_CHANGE_EVENT } from '../../utils/documentEvents'

interface SidebarProps {
  user?: Partial<TokenUser>
  open?: boolean
  page?: string
  onNavigate?: (page: string) => void
  onLogout?: () => void
}

interface NavItem {
  key: string
  label: string
  path: string
  icon: React.ReactNode
  badge?: string
  roles?: Role[]
}

const REVIEWER_ROLES = new Set<string>([Role.REVIEWER, Role.LEADER, Role.ADMIN, Role.SYSTEM_ADMIN])
const LEADER_ROLES = new Set<string>([Role.LEADER, Role.ADMIN, Role.SYSTEM_ADMIN])
const CLERK_ROLES = new Set<string>([Role.CLERK, Role.LEADER, Role.ADMIN, Role.SYSTEM_ADMIN])
const HIDDEN_NAV_KEYS = new Set(['adminUserDetail', 'orgNodeManager', 'documentWorkflowActions'])

export default function Sidebar({
  user: propUser,
  open = true,
  page,
  onNavigate,
  onLogout,
}: SidebarProps) {
  const storeUser = useAuthStore((s) => s.user)
  const clearAuth = useAuthStore((s) => s.clear)
  const navigate = useNavigate()
  const location = useLocation()
  const [counts, setCounts] = useState<{ vanBan?: number; kyNhay?: number; duyet?: number; kyPhatHanh?: number; phatHanh?: number }>({})
  const [avatarError, setAvatarError] = useState(false)

  const fetchCounts = useCallback(() => {
    const userRole = propUser?.role || storeUser?.role
    const isReviewerPlus = Boolean(userRole && REVIEWER_ROLES.has(userRole))
    const isLeaderPlus = Boolean(userRole && LEADER_ROLES.has(userRole))
    const isClerkPlus = Boolean(userRole && CLERK_ROLES.has(userRole))

    Promise.allSettled([
      documentsApi.drafts({ status: 'DRAFT', size: 1 }),
      isReviewerPlus ? documentsApi.pendingReview({ size: 1 }) : Promise.resolve(null),
      isLeaderPlus ? documentsApi.drafts({ status: 'PENDING_APPROVAL', size: 1 }) : Promise.resolve(null),
      isClerkPlus ? documentsApi.drafts({ status: 'APPROVED', size: 1 }) : Promise.resolve(null),
      isClerkPlus ? documentsApi.pendingSign({ size: 1 }) : Promise.resolve(null),
      isClerkPlus ? documentsApi.pendingPublish({ size: 1 }) : Promise.resolve(null),
    ]).then(([draftRes, pendingRevRes, pendingApproveRes, approvedRes, signRes, publishRes]) => {
      const getTotal = (res: PromiseSettledResult<unknown>): number | undefined => {
        if (res.status !== 'fulfilled' || !res.value) return undefined
        const val = res.value
        if (Array.isArray(val)) return val.length
        const obj = val as { totalElements?: number; total?: number; content?: unknown[]; items?: unknown[] }
        return obj.totalElements ?? obj.total ?? obj.content?.length ?? obj.items?.length
      }
      const draftTotal = getTotal(draftRes)
      const pendingRevTotal = getTotal(pendingRevRes)
      const pendingApproveTotal = getTotal(pendingApproveRes)
      const approvedTotal = getTotal(approvedRes)
      const signTotal = getTotal(signRes)
      const publishTotal = getTotal(publishRes)

      const phatHanhCount = (approvedTotal || 0) + (signTotal || 0) + (publishTotal || 0)

      setCounts({
        vanBan: draftTotal,
        kyNhay: pendingRevTotal,
        duyet: pendingApproveTotal,
        kyPhatHanh: phatHanhCount > 0 ? phatHanhCount : undefined,
        phatHanh: phatHanhCount > 0 ? phatHanhCount : undefined,
      })
    }).catch(() => {
      // Fallback silently if badge count fetch fails
    })
  }, [propUser?.role, storeUser?.role])

  useEffect(() => {
    fetchCounts()
    const handleDocumentChange = () => {
      fetchCounts()
    }
    window.addEventListener(DOCUMENT_CHANGE_EVENT, handleDocumentChange)
    return () => {
      window.removeEventListener(DOCUMENT_CHANGE_EVENT, handleDocumentChange)
    }
  }, [fetchCounts])

  const user = propUser || storeUser

  const displayName =
    user?.fullName ||
    user?.displayName ||
    user?.name ||
    user?.username ||
    ''

  const userEmail =
    user?.email ||
    user?.contactEmail ||
    (user?.username ? `${user.username}@epu.edu.vn` : '')

  const initials = (() => {
    const trimmed = displayName.trim()
    const words = trimmed.split(/\s+/)
    if (words.length >= 2) {
      return (words[0][0] + words[words.length - 1][0]).toUpperCase()
    }
    return trimmed.slice(0, 2).toUpperCase() || 'AD'
  })()

  const handleLogout = () => {
    if (onLogout) {
      onLogout()
    } else {
      void authApi.logout().finally(() => {
        clearAuth()
        navigate(ROUTES.login)
      })
    }
  }

  const navItems: NavItem[] = [
    {
      key: 'vanBan',
      label: 'Văn bản',
      path: ROUTES.vanBan,
      icon: (
        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
        </svg>
      ),
      badge: counts.vanBan !== undefined ? String(counts.vanBan) : undefined,
    },
    {
      key: 'kyNhay',
      label: 'Ký nháy thể thức',
      path: ROUTES.kyNhay,
      roles: [Role.REVIEWER, Role.LEADER, Role.ADMIN, Role.SYSTEM_ADMIN],
      icon: (
        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
        </svg>
      ),
      badge: counts.kyNhay !== undefined ? String(counts.kyNhay) : undefined,
    },
    {
      key: 'duyet',
      label: 'Phê duyệt văn bản',
      path: ROUTES.duyet,
      roles: [Role.LEADER, Role.ADMIN, Role.SYSTEM_ADMIN],
      icon: (
        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
      ),
      badge: counts.duyet !== undefined ? String(counts.duyet) : undefined,
    },
    {
      key: 'phatHanh',
      label: 'Cấp số & Phát hành',
      path: ROUTES.phatHanh,
      roles: [Role.CLERK, Role.LEADER, Role.ADMIN, Role.SYSTEM_ADMIN],
      icon: (
        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
        </svg>
      ),
      badge: counts.phatHanh !== undefined ? String(counts.phatHanh) : undefined,
    },
    {
      key: 'traCuu',
      label: 'Tra cứu văn bản',
      path: ROUTES.traCuu,
      icon: (
        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
        </svg>
      ),
    },
    {
      key: 'danhMuc',
      label: 'Danh mục',
      path: ROUTES.danhMuc,
      icon: (
        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
        </svg>
      ),
    },

    {
      key: 'auditLogs',
      label: 'Nhật ký (Audit)',
      path: ROUTES.auditLogs,
      roles: [Role.ADMIN, Role.SYSTEM_ADMIN],
      icon: (
        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
      ),
    },
    {
      key: 'changeHistory',
      label: 'Lịch sử thay đổi',
      path: ROUTES.changeHistory,
      roles: [Role.ADMIN, Role.SYSTEM_ADMIN],
      icon: (
        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
        </svg>
      ),
    },
    {
      key: 'quanTri',
      label: 'Quản trị hệ thống',
      path: ROUTES.quanTri,
      roles: [Role.ADMIN, Role.SYSTEM_ADMIN],
      icon: (
        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
        </svg>
      ),
    },
    {
      key: 'documentBookManager',
      label: 'Sổ văn bản',
      path: ROUTES.documentBooks,
      roles: [Role.ADMIN, Role.SYSTEM_ADMIN],
      icon: (
        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M5 4h12a2 2 0 012 2v14H7a2 2 0 01-2-2V4zm0 0v14a2 2 0 002 2m3-12h5m-5 4h5" />
        </svg>
      ),
    },
    {
      key: 'fileStorageManager',
      label: 'Kho lưu trữ file',
      path: ROUTES.fileStorage,
      roles: [Role.ADMIN, Role.SYSTEM_ADMIN],
      icon: (
        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M4 7h5l2 2h9v9a2 2 0 01-2 2H4a2 2 0 01-2-2V7a2 2 0 012-2h5" />
        </svg>
      ),
    },
    {
      key: 'systemHealth',
      label: 'Sức khỏe hệ thống',
      path: ROUTES.systemHealth,
      roles: [Role.ADMIN, Role.SYSTEM_ADMIN],
      icon: (
        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M3 12h4l2-6 4 12 2-6h6" />
        </svg>
      ),
    },
  ]

  const isCurrentActive = (item: NavItem) => {
    if (page) return page === item.key
    if (location.pathname === item.path) return true
    if (item.path !== '/' && location.pathname.startsWith(item.path)) return true
    return false
  }

  if (!open) return null

  if (!user) {
    return (
      <aside className="w-64 flex-shrink-0 bg-surface border-r border-rule flex flex-col h-screen select-none">
        <div className="p-4 border-b border-rule flex items-center gap-3">
          <div className="w-9 h-9 rounded-sm bg-surface-dim animate-pulse" />
          <div className="min-w-0 flex-1 space-y-2">
            <div className="h-3 bg-surface-dim rounded-sm w-3/4 animate-pulse" />
            <div className="h-2 bg-surface-dim rounded-sm w-1/2 animate-pulse" />
          </div>
        </div>
        <div className="flex-1 p-3 space-y-2">
          {[1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="h-9 bg-surface-dim rounded-sm animate-pulse" />
          ))}
        </div>
      </aside>
    )
  }

  return (
    <aside className="w-64 flex-shrink-0 bg-surface border-r border-rule flex flex-col h-screen select-none">
      {/* Tiêu đề thương hiệu */}
      <div className="p-4 border-b border-rule flex items-center gap-3">
        <div className="w-9 h-9 rounded-sm bg-brand flex items-center justify-center text-white font-bold text-sm shrink-0">
          ĐH
        </div>
        <div className="min-w-0 flex-1">
          <h1 className="font-display font-bold text-ink text-sm leading-tight truncate">
            Đại học Điện Lực
          </h1>
          <p className="text-[11px] text-faint font-medium">
            e-Office Portal
          </p>
        </div>
      </div>

      {/* Danh sách điều hướng */}
      <nav className="flex-1 overflow-y-auto px-2 py-3 space-y-0.5">
        {navItems
          .filter((item) => {
            if (HIDDEN_NAV_KEYS.has(item.key)) return false
            if (item.roles && (!user?.role || !item.roles.includes(user.role as Role))) return false
            return true
          })
          .map((item) => {
          const active = isCurrentActive(item)
          const content = (
            <>
              <span className={`transition-colors ${active ? 'text-brand' : 'text-dim group-hover:text-ink'}`}>
                {item.icon}
              </span>
              <span className="text-sm flex-1 truncate">{item.label}</span>
              {item.badge && (
                <span
                  className={`text-[11px] px-1.5 py-0.5 rounded-sm font-medium tabular-nums ${
                    active
                      ? 'bg-brand text-white'
                      : 'bg-canvas border border-rule text-dim group-hover:text-ink'
                  }`}
                >
                  {item.badge}
                </span>
              )}
            </>
          )

          const itemClassName = `group flex items-center gap-3 px-3 py-2 rounded-sm border-l-2 transition-colors ${
            active
              ? 'border-brand bg-canvas text-ink font-semibold'
              : 'border-transparent text-dim hover:text-ink hover:bg-surface-dim/60 font-medium'
          }`

          if (onNavigate) {
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => onNavigate(item.key)}
                className={`w-full text-left cursor-pointer ${itemClassName}`}
              >
                {content}
              </button>
            )
          }

          return (
            <Link
              key={item.key}
              to={item.path}
              className={itemClassName}
            >
              {content}
            </Link>
          )
        })}
      </nav>

      {/* Thông tin người dùng và nút đăng xuất */}
      <div className="p-3 border-t border-rule bg-surface">
        <div className="flex items-center justify-between gap-2">
          <Link
            to={ROUTES.profile}
            title="Nhấn để xem trang cá nhân"
            aria-label="Xem trang cá nhân"
            className="flex items-center gap-2.5 min-w-0 flex-1 p-1.5 rounded-sm hover:bg-canvas transition-colors cursor-pointer group"
          >
            {user.avatarUrl && !avatarError ? (
              <img
                src={user.avatarUrl}
                alt={`Ảnh đại diện của ${displayName}`}
                onError={() => setAvatarError(true)}
                className="w-8 h-8 rounded-sm object-cover border border-rule flex-shrink-0"
              />
            ) : (
              <div className="w-8 h-8 rounded-sm bg-brand/10 border border-brand/30 text-brand group-hover:bg-brand group-hover:text-white flex items-center justify-center font-bold text-xs flex-shrink-0 transition-colors">
                {initials}
              </div>
            )}
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-ink group-hover:text-brand truncate leading-tight transition-colors">
                {displayName}
              </p>
              <p className="text-xs text-faint truncate mt-0.5">{userEmail || user.role || 'Trang cá nhân'}</p>
            </div>
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            title="Đăng xuất"
            aria-label="Đăng xuất"
            className="p-2 rounded-sm text-dim hover:text-bad hover:bg-bad/10 transition-colors cursor-pointer shrink-0"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1"
              />
            </svg>
          </button>
        </div>
      </div>
    </aside>
  )
}
