// Tab quản lý tài khoản người dùng hệ thống và phân quyền vai trò
import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import adminApi from '../../api/admin.api'
import type { AdminUser } from '../../api/types'
import type { Role } from '../../constants/roles'
import StatusBadge, { type StatusBadgeVariant } from '../common/StatusBadge'
import { toast } from '../common/toast'
import AccountModal from './AccountModal'

export interface AccountUIItem {
  id: number
  name: string
  username: string
  email: string
  role: string
  unit: string
  status: string
  avatar: string
  lastLogin: string
  createdAt: string
  phone?: string
  deleted?: boolean
}

// Ánh xạ vai trò sang biến thể StatusBadge chuẩn semantic
const ROLE_VARIANTS: Record<string, StatusBadgeVariant> = {
  SYSTEM_ADMIN: 'bad',
  ADMIN: 'bad',
  'Quản trị viên': 'bad',
  CLERK: 'accent',
  'Cán bộ văn thư': 'accent',
  'Người soạn thảo': 'accent',
  REVIEWER: 'warn',
  'Người duyệt': 'warn',
  LEADER: 'ok',
  'Người ký phát hành': 'ok',
  USER: 'neutral',
  'Người dùng': 'neutral',
}

// Component quản lý danh sách tài khoản người dùng
export default function TaiKhoanTab() {
  const [accounts, setAccounts] = useState<AccountUIItem[]>([])
  const [selected, setSelected] = useState<AccountUIItem | null>(null)
  const [showCreate, setShowCreate] = useState(false)
  const [roleFilter, setRoleFilter] = useState('Tất cả')
  const [statusFilter, setStatusFilter] = useState('Tất cả')
  const [search, setSearch] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search)
    }, 350)
    return () => clearTimeout(timer)
  }, [search])

  const toAccount = (user: AdminUser): AccountUIItem => ({
    id: user.id,
    name: user.fullName || user.username,
    username: user.username,
    email: user.email,
    role: user.role || 'USER',
    unit: 'Chưa phân công',
    status: user.userStatusCd === 'LOCKED' ? 'Bị khóa' : (user.userStatusCd === 'DISABLED' || user.userStatusCd === 'BANNED') ? 'Bị cấm' : 'Hoạt động',
    avatar: (user.fullName || user.username || '??').slice(0, 2).toUpperCase(),
    lastLogin: user.lastLoginAt || 'Chưa đăng nhập',
    createdAt: user.createdDate || '-',
    deleted: user.deleted,
  })

  // Nạp danh sách tài khoản từ API quản trị theo bộ lọc và trang hiện tại
  const loadUsers = useCallback(() => {
    setLoading(true)
    const validRoles = ['USER', 'CLERK', 'REVIEWER', 'LEADER', 'ADMIN', 'SYSTEM_ADMIN']
    const role = validRoles.includes(roleFilter) ? (roleFilter as Role) : undefined
    const isDeleted = statusFilter === 'DELETED'
    const userStatusCd = statusFilter === 'Tất cả' || isDeleted ? undefined : statusFilter
    adminApi
      .listUsers({ keyword: debouncedSearch || undefined, role, userStatusCd, deleted: isDeleted ? true : undefined, page, size: 10, sortBy: 'createdDate', sortDirection: 'DESC' })
      .then(result => {
        const listData = Array.isArray(result) ? result : (result as { content?: AdminUser[]; items?: AdminUser[] })?.content ?? (result as { content?: AdminUser[]; items?: AdminUser[] })?.items ?? []
        setAccounts(listData.map(toAccount))
        setTotalPages(result?.totalPages ?? (Array.isArray(result) ? 1 : 0))
        setError('')
      })
      .catch((err: unknown) => {
        const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message
        setError(msg || 'Không thể tải danh sách tài khoản từ máy chủ.')
      })
      .finally(() => setLoading(false))
  }, [debouncedSearch, roleFilter, statusFilter, page])

  useEffect(() => {
    loadUsers()
  }, [loadUsers])

  // Tạo tài khoản mới qua API quản trị
  const handleCreateUser = async (form: { username?: string; email: string; password?: string; role: string }) => {
    try {
      const trimmedPassword = form.password?.trim()
      if (!trimmedPassword) {
        throw new Error('Vui lòng nhập mật khẩu khởi tạo cho tài khoản.')
      }

      const trimmedEmail = form.email.trim()
      const cleanEmail = trimmedEmail.includes('@') ? trimmedEmail : `${trimmedEmail}@epu.edu.vn`
      const rawUser = form.username?.trim() || cleanEmail.split('@')[0]
      const derivedUsername = rawUser
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-zA-Z0-9._-]/g, '')
        .toLowerCase()

      const validRoles = ['USER', 'CLERK', 'REVIEWER', 'LEADER', 'ADMIN', 'SYSTEM_ADMIN']
      const targetRole = (validRoles.includes(form.role)
        ? form.role
        : form.role === 'Quản trị viên'
        ? 'ADMIN'
        : 'USER') as Role

      const created = await adminApi.createUser({
        username: derivedUsername,
        email: cleanEmail,
        password: trimmedPassword,
        role: targetRole,
        mustChangePassword: true,
      })
      if (created) {
        setAccounts(prev => [toAccount(created), ...prev.filter(a => a.id !== created.id)])
      }
      toast.success(`Đã tạo tài khoản "${derivedUsername}" thành công.`)
      loadUsers()
    } catch (err: unknown) {
      const e = err as { response?: { status?: number; data?: { message?: string } }; message?: string }
      const status = e?.response?.status
      const msg = e?.response?.data?.message || e?.message
      let friendlyError = msg || 'Tạo tài khoản thất bại.'
      if (status === 403) {
        friendlyError =
          form.role === 'SYSTEM_ADMIN'
            ? 'Lỗi 403: Chỉ tài khoản SYSTEM_ADMIN mới được phép tạo vai trò SYSTEM_ADMIN.'
            : 'Lỗi 403: Tài khoản hiện tại không có quyền tạo người dùng. Vui lòng đăng nhập với ADMIN hoặc SYSTEM_ADMIN.'
      }
      setError(friendlyError)
      throw new Error(friendlyError, { cause: err })
    }
  }

  // Thực thi thao tác khóa, mở khóa, cấm, kích hoạt, xóa mềm hoặc khôi phục tài khoản
  const handleAccountAction = async (action: 'lock' | 'unlock' | 'ban' | 'activate' | 'delete' | 'restore') => {
    if (!selected) return
    const targetId = selected.id
    try {
      let msg = ''
      if (action === 'lock') {
        await adminApi.lockUser(targetId)
        msg = `Đã khóa tài khoản "${selected.name}".`
      } else if (action === 'unlock') {
        await adminApi.unlockUser(targetId)
        msg = `Đã mở khóa tài khoản "${selected.name}".`
      } else if (action === 'ban') {
        await adminApi.banUser(targetId)
        msg = `Đã cấm tài khoản "${selected.name}".`
      } else if (action === 'activate') {
        await adminApi.activateUser(targetId)
        msg = `Đã kích hoạt tài khoản "${selected.name}".`
      } else if (action === 'delete') {
        await adminApi.deleteUser(targetId)
        msg = `Đã xóa mềm tài khoản "${selected.name}".`
      } else if (action === 'restore') {
        await adminApi.restoreUser(targetId)
        msg = `Đã khôi phục tài khoản "${selected.name}".`
      }

      setAccounts(prev => prev.map(acc => {
        if (acc.id === targetId) {
          if (action === 'lock') return { ...acc, status: 'Bị khóa' }
          if (action === 'unlock') return { ...acc, status: 'Hoạt động' }
          if (action === 'ban') return { ...acc, status: 'Bị cấm' }
          if (action === 'activate') return { ...acc, status: 'Hoạt động' }
          if (action === 'delete') return { ...acc, deleted: true }
          if (action === 'restore') return { ...acc, deleted: false }
        }
        return acc
      }))

      setSelected(prev => {
        if (!prev || prev.id !== targetId) return null
        if (action === 'lock') return { ...prev, status: 'Bị khóa' }
        if (action === 'unlock') return { ...prev, status: 'Hoạt động' }
        if (action === 'ban') return { ...prev, status: 'Bị cấm' }
        if (action === 'activate') return { ...prev, status: 'Hoạt động' }
        if (action === 'delete') return { ...prev, deleted: true }
        if (action === 'restore') return { ...prev, deleted: false }
        return prev
      })

      toast.success(msg)
      setError('')
      loadUsers()
    } catch (err: unknown) {
      const e = err as { response?: { data?: { message?: string } }; message?: string }
      toast.error(e?.response?.data?.message || e?.message || 'Không thể thực hiện thao tác.')
    }
  }

  return (
    <div>
      {loading && <p className="text-faint text-xs mb-3">Đang tải tài khoản...</p>}
      {error && <p className="text-bad text-xs mb-3">{error}</p>}
      <div className="flex items-center justify-between mb-4 flex-wrap gap-3">
        <div className="flex gap-2 flex-wrap">
          <div className="relative">
            <svg className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-faint" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
            <input
              value={search}
              onChange={e => { setSearch(e.target.value); setPage(1) }}
              placeholder="Tìm kiếm tài khoản, email..."
              className="bg-surface border border-rule rounded-sm pl-9 pr-3 py-2 text-xs text-ink placeholder:text-faint focus:border-brand w-60"
            />
          </div>
          <select value={roleFilter} onChange={e => { setRoleFilter(e.target.value); setPage(1) }} className="bg-surface border border-rule rounded-sm px-2.5 py-2 text-xs text-ink focus:border-brand">
            <option value="Tất cả">Tất cả vai trò</option>
            <option value="USER">USER (Người dùng)</option>
            <option value="CLERK">CLERK (Cán bộ văn thư)</option>
            <option value="REVIEWER">REVIEWER (Thẩm định)</option>
            <option value="LEADER">LEADER (Lãnh đạo)</option>
            <option value="ADMIN">ADMIN (Quản trị viên)</option>
            <option value="SYSTEM_ADMIN">SYSTEM_ADMIN (Quản trị hệ thống)</option>
          </select>
          <select value={statusFilter} onChange={e => { setStatusFilter(e.target.value); setPage(1) }} className="bg-surface border border-rule rounded-sm px-2.5 py-2 text-xs text-ink focus:border-brand">
            <option>Tất cả</option>
            <option value="ACTIVE">Hoạt động</option>
            <option value="LOCKED">Bị khóa</option>
            <option value="DISABLED">Bị cấm</option>
            <option value="DELETED">Đã xóa mềm</option>
          </select>
        </div>
        <button type="button" onClick={() => setShowCreate(true)} className="bg-brand hover:bg-brand-dim text-white text-xs px-3.5 py-2 rounded-sm font-medium cursor-pointer transition-colors">
          + Tạo tài khoản
        </button>
      </div>

      <div className={`grid gap-4 ${selected ? 'grid-cols-1 lg:grid-cols-3' : 'grid-cols-1'}`}>
        <div className={selected ? 'lg:col-span-2' : ''}>
          <div className="bg-canvas rounded-sm border border-rule overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-xs min-w-[680px]">
                <thead>
                  <tr className="border-b border-rule bg-surface text-dim font-medium">
                    <th className="text-left px-4 py-3">Người dùng</th>
                    <th className="text-left px-3 py-3 w-28 whitespace-nowrap">Vai trò</th>
                    <th className="text-left px-3 py-3 w-28 whitespace-nowrap">Trạng thái</th>
                    <th className="text-left px-3 py-3 w-32 whitespace-nowrap">Ngày tạo</th>
                    <th className="text-right px-4 py-3 w-20 whitespace-nowrap">Thao tác</th>
                  </tr>
                </thead>
                <tbody>
                  {accounts.map(acc => (
                    <tr
                      key={acc.id}
                      onClick={() => setSelected(s => (s?.id === acc.id ? null : acc))}
                      className={`border-b border-rule/60 hover:bg-surface/60 transition-colors cursor-pointer ${selected?.id === acc.id ? 'bg-brand/5' : ''}`}
                    >
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2.5">
                          <div className={`w-7 h-7 rounded-sm border flex items-center justify-center text-xs font-bold shrink-0 ${acc.status === 'Bị khóa' ? 'bg-surface border-rule text-dim' : 'bg-brand/5 border-brand/30 text-brand'}`}>
                            {acc.avatar}
                          </div>
                          <div>
                            <div className="text-ink font-medium">{acc.name}</div>
                            <div className="text-dim font-mono text-xs">{acc.email}</div>
                          </div>
                        </div>
                      </td>
                      <td className="px-3 py-3">
                        <StatusBadge variant={ROLE_VARIANTS[acc.role] || 'neutral'} showDot={false}>
                          {acc.role}
                        </StatusBadge>
                      </td>
                      <td className="px-3 py-3">
                        <StatusBadge variant={acc.deleted ? 'warn' : acc.status === 'Hoạt động' ? 'ok' : 'bad'}>
                          {acc.deleted ? 'Đã xóa' : acc.status}
                        </StatusBadge>
                      </td>
                      <td className="px-3 py-3 text-dim font-mono tabular-nums text-xs">{acc.createdAt}</td>
                      <td className="px-4 py-3 text-right">
                        <Link
                          to={`/admin/users/${acc.id}`}
                          onClick={e => e.stopPropagation()}
                          className="text-brand hover:underline font-medium text-xs"
                        >
                          Chi tiết
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="px-4 py-3 bg-surface border-t border-rule flex flex-wrap items-center justify-between gap-3 text-xs">
              <span className="text-dim text-xs tabular-nums">
                Trang <strong className="text-ink font-mono">{page}</strong> / <strong className="text-ink font-mono">{totalPages || 1}</strong> (Tối đa 10 tài khoản/trang)
              </span>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  disabled={page <= 1}
                  onClick={() => setPage(1)}
                  className="px-2 py-1 rounded-sm border border-rule bg-canvas text-dim hover:text-ink disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer text-xs"
                  title="Trang đầu"
                >
                  «
                </button>
                <button
                  type="button"
                  disabled={page <= 1}
                  onClick={() => setPage(p => Math.max(1, p - 1))}
                  className="px-2.5 py-1 rounded-sm border border-rule bg-canvas text-dim hover:text-ink disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer text-xs"
                >
                  Trước
                </button>
                <span className="px-3 py-1 font-mono tabular-nums text-xs font-medium text-ink bg-canvas border border-rule rounded-sm">
                  {page} / {totalPages || 1}
                </span>
                <button
                  type="button"
                  disabled={!totalPages || page >= totalPages}
                  onClick={() => setPage(p => p + 1)}
                  className="px-2.5 py-1 rounded-sm border border-rule bg-canvas text-dim hover:text-ink disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer text-xs"
                >
                  Sau
                </button>
                <button
                  type="button"
                  disabled={!totalPages || page >= totalPages}
                  onClick={() => setPage(totalPages)}
                  className="px-2 py-1 rounded-sm border border-rule bg-canvas text-dim hover:text-ink disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer text-xs"
                  title="Trang cuối"
                >
                  »
                </button>
              </div>
            </div>
          </div>
        </div>

        {selected && (
          <div className="bg-canvas border border-rule rounded-sm overflow-hidden p-5 space-y-4 self-start">
            <div className="flex items-center justify-between border-b border-rule pb-3">
              <h3 className="font-display font-semibold text-ink text-sm">Chi tiết tài khoản</h3>
              <button type="button" onClick={() => setSelected(null)} className="text-dim hover:text-ink text-xs cursor-pointer">Đóng</button>
            </div>
            <div>
              <div className="text-ink font-semibold">{selected.name}</div>
              <div className="text-dim text-xs font-mono">{selected.email}</div>
            </div>
            <div className="space-y-2 text-xs text-dim">
              <div>Username: <span className="text-ink font-mono">{selected.username}</span></div>
              <div>Role: <span className="text-brand font-medium">{selected.role}</span></div>
              <div>Status: <span className="text-ok font-medium">{selected.deleted ? 'Đã xóa mềm' : selected.status}</span></div>
            </div>
            <div className="pt-2">
              <Link
                to={`/admin/users/${selected.id}`}
                className="inline-flex items-center gap-1.5 text-brand hover:underline text-xs font-medium"
              >
                Xem hồ sơ chi tiết cán bộ
              </Link>
            </div>
            <div className="flex flex-wrap gap-2 pt-3 border-t border-rule">
              {selected.deleted ? (
                <button type="button" onClick={() => void handleAccountAction('restore')} className="bg-ok text-white text-xs px-2.5 py-1 rounded-sm cursor-pointer font-medium">Khôi phục TK</button>
              ) : (
                <>
                  {selected.status === 'Bị khóa' ? (
                    <button type="button" onClick={() => void handleAccountAction('unlock')} className="bg-ok text-white text-xs px-2.5 py-1 rounded-sm cursor-pointer">Mở khóa</button>
                  ) : (
                    <button type="button" onClick={() => void handleAccountAction('lock')} className="bg-bad text-white text-xs px-2.5 py-1 rounded-sm cursor-pointer">Khóa TK</button>
                  )}
                  <button type="button" onClick={() => void handleAccountAction('ban')} className="bg-bad hover:bg-bad/90 text-white text-xs px-2.5 py-1 rounded-sm cursor-pointer">Cấm</button>
                  <button type="button" onClick={() => void handleAccountAction('activate')} className="bg-ok hover:bg-ok-dim text-white text-xs px-2.5 py-1 rounded-sm cursor-pointer">Kích hoạt</button>
                  <button type="button" onClick={() => void handleAccountAction('delete')} className="bg-surface border border-rule text-bad text-xs px-2.5 py-1 rounded-sm cursor-pointer">Xóa mềm</button>
                </>
              )}
            </div>
          </div>
        )}
      </div>

      {showCreate && <AccountModal onClose={() => setShowCreate(false)} onSave={handleCreateUser} />}
    </div>
  )
}

