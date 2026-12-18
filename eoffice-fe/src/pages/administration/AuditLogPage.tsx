// Trang theo dõi nhật ký gọi API và truy vết hệ thống (Audit Log)
import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react'
import { auditLogsApi } from '../../api/operations.api'
import { adminApi } from '../../api/admin.api'
import type { PageResponse, UserAuditLogResponse } from '../../api/types'
import StatusBadge, { type StatusBadgeVariant } from '../../components/common/StatusBadge'
import { toast } from '../../components/common/toast'
import { formatDateTime } from '../../utils/format'

interface AuditLogEntry {
  id: string
  time: string
  rawTime?: string
  user: string
  email: string
  action: string
  methodName?: string
  resource: string
  ip: string
  userAgent?: string
  executionTimeMs?: number
  status: string
  paramContent?: unknown
  detail: string
}

const COMMON_ENDPOINTS = [
  { value: '/api/v1/documents', label: 'Quản lý Văn bản (/documents)' },
  { value: '/api/v1/documents/drafts', label: 'Dự thảo văn bản (/documents/drafts)' },
  { value: '/api/v1/documents/pending-review', label: 'Chờ duyệt (/pending-review)' },
  { value: '/api/v1/documents/pending-sign', label: 'Chờ ký số (/pending-sign)' },
  { value: '/api/v1/documents/pending-publish', label: 'Chờ ban hành (/pending-publish)' },
  { value: '/api/v1/document-books', label: 'Sổ văn bản (/document-books)' },
  { value: '/api/v1/file-storage', label: 'Kho lưu trữ file (/file-storage)' },
  { value: '/api/v1/auth/login', label: 'Đăng nhập hệ thống (/auth/login)' },
  { value: '/api/v1/admin/users', label: 'Quản lý người dùng (/admin/users)' },
  { value: '/api/v1/position-assignments', label: 'Bổ nhiệm kiêm nhiệm (/position-assignments)' },
  { value: '/api/v1/admin/pki/ca', label: 'Chứng thư số CA (/admin/pki/ca)' },
  { value: '/api/v1/dictionary-items', label: 'Từ điển hệ thống (/dictionary-items)' },
  { value: '/api/v1/change-history-logs', label: 'Lịch sử thay đổi dữ liệu (/change-history-logs)' },
]

interface MethodInfo {
  httpMethod: 'GET' | 'POST' | 'PUT' | 'DELETE' | 'PATCH'
  actionName: string
  variant: StatusBadgeVariant
}

// Chuẩn hóa phương thức HTTP và biến thể nhãn trạng thái từ tên hàm hoặc URI
function resolveMethodInfo(methodName?: string, requestUri?: string): MethodInfo {
  const m = (methodName || '').toUpperCase()
  const uri = (requestUri || '').toLowerCase()

  // Khớp trực tiếp HTTP Method chuẩn
  if (m === 'GET') return { httpMethod: 'GET', actionName: 'Truy vấn', variant: 'ok' }
  if (m === 'POST') return { httpMethod: 'POST', actionName: 'Tạo mới / Thực thi', variant: 'accent' }
  if (m === 'PUT') return { httpMethod: 'PUT', actionName: 'Cập nhật', variant: 'warn' }
  if (m === 'DELETE') return { httpMethod: 'DELETE', actionName: 'Xóa dữ liệu', variant: 'bad' }
  if (m === 'PATCH') return { httpMethod: 'PATCH', actionName: 'Sửa đổi một phần', variant: 'warn' }

  // Nhận diện theo tên nghiệp vụ backend
  if (m.includes('LOGIN')) return { httpMethod: 'POST', actionName: 'Đăng nhập', variant: 'ok' }
  if (m.includes('CREATE') || m.includes('DRAFT')) return { httpMethod: 'POST', actionName: 'Tạo dự thảo', variant: 'accent' }
  if (m.includes('UPLOAD')) return { httpMethod: 'POST', actionName: 'Tải file lên', variant: 'accent' }
  if (m.includes('SUBMIT')) return { httpMethod: 'POST', actionName: 'Gửi duyệt', variant: 'accent' }
  if (m.includes('APPROVE')) return { httpMethod: 'POST', actionName: 'Phê duyệt', variant: 'accent' }
  if (m.includes('PUBLISH')) return { httpMethod: 'POST', actionName: 'Ban hành', variant: 'accent' }
  if (m.includes('SIGN')) return { httpMethod: 'POST', actionName: 'Ký số PKI', variant: 'accent' }
  if (m.includes('REVISION')) return { httpMethod: 'POST', actionName: 'Y/c chỉnh sửa', variant: 'warn' }
  if (m.includes('LOCK')) return { httpMethod: 'PUT', actionName: 'Khóa tài khoản', variant: 'bad' }
  if (m.includes('UPDATE') || m.includes('EDIT')) return { httpMethod: 'PUT', actionName: 'Cập nhật', variant: 'warn' }
  if (m.includes('DELETE') || m.includes('REMOVE')) return { httpMethod: 'DELETE', actionName: 'Xóa dữ liệu', variant: 'bad' }
  if (
    m.includes('GET') ||
    m.includes('FIND') ||
    m.includes('SEARCH') ||
    m.includes('LIST') ||
    m.includes('READ') ||
    m.includes('QUERY') ||
    m.includes('COUNT') ||
    m.includes('LOOKUP') ||
    m.includes('HEALTH') ||
    m.includes('TIMELINE') ||
    m.includes('ME')
  ) {
    return { httpMethod: 'GET', actionName: 'Truy vấn dữ liệu', variant: 'ok' }
  }

  // Suy luận từ URL Endpoint nếu backend chỉ lưu đường dẫn
  if (uri.includes('/drafts') || uri.includes('/upload') || uri.includes('/approve') || uri.includes('/sign') || uri.includes('/publish') || uri.includes('/batch-delete')) {
    return { httpMethod: 'POST', actionName: m || 'Xử lý dữ liệu', variant: 'accent' }
  }
  if (uri.includes('/close') || uri.includes('/lock') || uri.includes('/reopen')) {
    return { httpMethod: 'PUT', actionName: m || 'Cập nhật', variant: 'warn' }
  }
  if (
    uri.includes('/download') ||
    uri.includes('/details') ||
    uri.includes('/timeline') ||
    uri.includes('/eligible') ||
    uri.includes('/lookup') ||
    uri.includes('/health') ||
    uri.includes('/summary') ||
    uri.includes('/history') ||
    uri.includes('/me') ||
    uri.includes('/status') ||
    uri.includes('/verify')
  ) {
    return { httpMethod: 'GET', actionName: m || 'Truy vấn', variant: 'ok' }
  }

  return { httpMethod: 'GET', actionName: m || 'API', variant: 'neutral' }
}

// Định dạng dữ liệu tham số sang chuỗi JSON dễ đọc
function parsePrettyJson(data: unknown): string {
  if (data === null || data === undefined || data === '') return 'Không có dữ liệu tham số (Empty body)'
  if (typeof data === 'object') {
    try {
      return JSON.stringify(data, null, 2)
    } catch {
      return String(data)
    }
  }
  if (typeof data === 'string') {
    const trimmed = data.trim()
    if ((trimmed.startsWith('{') && trimmed.endsWith('}')) || (trimmed.startsWith('[') && trimmed.endsWith(']'))) {
      try {
        const parsed = JSON.parse(trimmed)
        return JSON.stringify(parsed, null, 2)
      } catch {
        return trimmed
      }
    }
    return trimmed
  }
  return String(data)
}

function toStartOfDayIso(dateStr?: string): string | undefined {
  if (!dateStr || !dateStr.trim()) return undefined
  try {
    const d = new Date(`${dateStr.trim()}T00:00:00`)
    return isNaN(d.getTime()) ? undefined : d.toISOString()
  } catch {
    return undefined
  }
}

function toEndOfDayIso(dateStr?: string): string | undefined {
  if (!dateStr || !dateStr.trim()) return undefined
  try {
    const d = new Date(`${dateStr.trim()}T23:59:59.999`)
    return isNaN(d.getTime()) ? undefined : d.toISOString()
  } catch {
    return undefined
  }
}

const PAGE_SIZE = 20

// Component trang nhật ký hệ thống Audit Log
export default function AuditLogPage() {
  const [filters, setFilters] = useState({
    username: '',
    requestUri: '',
    createdFrom: '',
    createdTo: '',
  })
  const [appliedFilters, setAppliedFilters] = useState(filters)
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(0)
  const [totalElements, setTotalElements] = useState<number | null>(null)
  const [selected, setSelected] = useState<string | null>(null)
  const [remoteLogs, setRemoteLogs] = useState<AuditLogEntry[] | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [copiedId, setCopiedId] = useState(false)
  const [usernames, setUsernames] = useState<string[]>([])
  const [customUriMode, setCustomUriMode] = useState(false)

  // Tải danh sách người dùng trong hệ thống để gợi ý cho bộ lọc
  useEffect(() => {
    adminApi.listUsers({ size: 100 })
      .then((res) => {
        const items = res?.content || (Array.isArray(res) ? res : [])
        const names = Array.from(new Set(items.map((u) => u.username).filter(Boolean)))
        setUsernames(names as string[])
      })
      .catch(() => {})
  }, [])

  // Nạp dữ liệu nhật ký theo bộ lọc và trang hiện tại
  const load = useCallback(() => {
    setLoading(true)
    const rawUri = appliedFilters.requestUri?.trim()
    const normalizedUri = rawUri && !rawUri.startsWith('/api') && rawUri.startsWith('/')
      ? `/api/v1${rawUri}`
      : rawUri

    const params: Record<string, unknown> = {
      username: appliedFilters.username?.trim() || undefined,
      requestUri: normalizedUri || undefined,
      createdFrom: toStartOfDayIso(appliedFilters.createdFrom),
      createdTo: toEndOfDayIso(appliedFilters.createdTo),
      page,
      size: PAGE_SIZE,
      sortBy: 'createdDate',
      sortDirection: 'DESC' as const,
    }
    auditLogsApi
      .list(params)
      .then((response) => {
        setError('')
        const resObj = response as PageResponse<UserAuditLogResponse> & { items?: UserAuditLogResponse[] }
        const items = resObj?.content || resObj?.items || (Array.isArray(response) ? (response as UserAuditLogResponse[]) : [])
        if (Array.isArray(items)) {
          setRemoteLogs(
            items.map((log: UserAuditLogResponse, index: number) => {
              const execTime = typeof log.executionTimeMs === 'number'
                ? log.executionTimeMs
                : (typeof log.executionTime === 'number' ? (log.executionTime as number) : undefined)

              return {
                id: (log.id as string) || `LOG-${index}`,
                time: formatDateTime(log.createdDate || (log.createdAt as string)),
                rawTime: String(log.createdDate || log.createdAt || ''),
                user: (log.username as string) || (log.user as string) || 'Hệ thống',
                email: (log.email as string) || '—',
                action: (log.methodName as string) || (log.action as string) || 'API',
                methodName: (log.methodName as string) || '',
                resource: (log.requestUri as string) || (log.resource as string) || '—',
                ip: (log.clientIp as string) || (log.ip as string) || '127.0.0.1',
                userAgent: (log.userAgent as string) || '',
                executionTimeMs: execTime,
                status: (log.status as string) || 'Thành công',
                paramContent: log.paramContent,
                detail: parsePrettyJson(log.paramContent ?? (log.detail as string) ?? ''),
              }
            })
          )
          setTotalPages(resObj?.totalPages || (items.length > 0 ? 1 : 0))
          setTotalElements(resObj?.totalElements ?? items.length)
        }
      })
      .catch((err: unknown) => {
        const errMsg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message
        if (errMsg) setError(`Lỗi máy chủ: ${errMsg}`)
        else setError('Không thể tải nhật ký hệ thống.')
        setRemoteLogs(null)
      })
      .finally(() => {
        setLoading(false)
      })
  }, [appliedFilters, page])

  useEffect(() => {
    load()
  }, [load])

  const activeLogs = useMemo(() => remoteLogs ?? [], [remoteLogs])
  // Kết hợp lọc phía máy chủ và tinh chỉnh an toàn phía client
  const filtered = useMemo(() => {
    return activeLogs.filter((log) => {
      if (appliedFilters.username?.trim()) {
        const u = appliedFilters.username.trim().toLowerCase()
        if (!log.user?.toLowerCase().includes(u)) return false
      }
      if (appliedFilters.requestUri?.trim()) {
        const uri = appliedFilters.requestUri.trim().toLowerCase()
        if (!log.resource?.toLowerCase().includes(uri)) return false
      }
      if (appliedFilters.createdFrom) {
        const logDate = (log.rawTime || '').slice(0, 10)
        if (logDate && logDate < appliedFilters.createdFrom) return false
      }
      if (appliedFilters.createdTo) {
        const logDate = (log.rawTime || '').slice(0, 10)
        if (logDate && logDate > appliedFilters.createdTo) return false
      }
      return true
    })
  }, [activeLogs, appliedFilters])

  const selectedLog = activeLogs.find((l) => l.id === selected)

  const [exporting, setExporting] = useState(false)

  const handleSearch = (e?: FormEvent) => {
    if (e) e.preventDefault()
    setPage(1)
    setAppliedFilters({ ...filters })
  }

  const handleReset = () => {
    const empty = {
      username: '',
      requestUri: '',
      createdFrom: '',
      createdTo: '',
    }
    setFilters(empty)
    setAppliedFilters(empty)
    setPage(1)
  }

  const hasActiveFilter = Boolean(
    appliedFilters.username?.trim() ||
    appliedFilters.requestUri?.trim() ||
    appliedFilters.createdFrom ||
    appliedFilters.createdTo
  )

  // Xuất danh sách log đang lọc ra tệp CSV
  const handleExportReport = () => {
    try {
      setExporting(true)
      const headers = [
        'Mã log',
        'Thời gian',
        'Người dùng',
        'Email',
        'Phương thức HTTP',
        'Hàm/Controller (BE)',
        'Tài nguyên/URI',
        'Địa chỉ IP',
        'Thời gian xử lý (ms)',
        'User Agent (Trình duyệt)',
        'Trạng thái',
        'Chi tiết tham số',
      ]
      const rows = filtered.map((log) => {
        const mInfo = resolveMethodInfo(log.methodName || log.action, log.resource)
        return [
          `"${String(log.id).replace(/"/g, '""')}"`,
          `"${String(log.time || '').replace(/"/g, '""')}"`,
          `"${String(log.user || '').replace(/"/g, '""')}"`,
          `"${String(log.email || '').replace(/"/g, '""')}"`,
          `"${String(mInfo.httpMethod)}"`,
          `"${String(log.methodName || log.action || '').replace(/"/g, '""')}"`,
          `"${String(log.resource || '').replace(/"/g, '""')}"`,
          `"${String(log.ip || '').replace(/"/g, '""')}"`,
          `"${log.executionTimeMs !== undefined ? `${log.executionTimeMs}ms` : ''}"`,
          `"${String(log.userAgent || '').replace(/"/g, '""')}"`,
          `"${String(log.status || '').replace(/"/g, '""')}"`,
          `"${String(log.detail || '').replace(/"/g, '""')}"`,
        ]
      })

      const csvContent = '\uFEFF' + [headers.join(','), ...rows.map(r => r.join(','))].join('\r\n')
      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `Bao_cao_nhat_ky_he_thong_${new Date().toISOString().slice(0, 10)}.csv`
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      URL.revokeObjectURL(url)

      toast.success('Đã xuất báo cáo nhật ký hệ thống thành công (file .CSV)!')
    } catch {
      toast.error('Xuất báo cáo thất bại. Vui lòng thử lại.')
    } finally {
      setExporting(false)
    }
  }

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text).then(() => {
      setCopiedId(true)
      setTimeout(() => setCopiedId(false), 2000)
    })
  }

  return (
    <div className="p-6 space-y-4">
      {error && <div className="p-3 rounded-sm bg-bad/5 border border-bad/30 text-bad text-xs">{error}</div>}

      {/* Tiêu đề trang */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="font-display font-bold text-ink text-lg">Nhật ký hệ thống — Audit Log</h1>
          <p className="text-dim text-xs mt-0.5">
            Ghi vết toàn diện các yêu cầu API, lưu lượng truy cập, thiết bị và thời gian xử lý của hệ thống
          </p>
        </div>
        <div className="flex items-center gap-2">
          {hasActiveFilter ? (
            <span className="text-xs text-brand bg-brand/5 border border-brand/30 px-2.5 py-1.5 rounded-sm font-mono tabular-nums">
              Khớp lọc: <strong className="text-ink font-semibold">{filtered.length}</strong> / {activeLogs.length} bản ghi
            </span>
          ) : totalElements !== null ? (
            <span className="text-xs text-dim bg-surface border border-rule px-2.5 py-1.5 rounded-sm font-mono tabular-nums">
              Tổng số: <strong className="text-ink font-semibold">{totalElements}</strong> lượt gọi
            </span>
          ) : null}
          <button
            type="button"
            onClick={handleExportReport}
            disabled={exporting || filtered.length === 0}
            className="flex items-center gap-1.5 bg-surface border border-rule text-ink hover:border-brand text-xs font-medium px-3 py-1.5 rounded-sm transition-colors cursor-pointer disabled:opacity-50"
          >
            <span>{exporting ? 'Đang xuất...' : 'Xuất CSV'}</span>
          </button>
        </div>
      </div>

      {/* Bộ lọc tìm kiếm */}
      <form onSubmit={handleSearch} className="bg-canvas rounded-sm border border-rule p-4 space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div>
            <label className="text-xs text-dim font-medium block mb-1">Người dùng (Username)</label>
            <input
              list="user-suggestions"
              value={filters.username}
              onChange={(e) => setFilters((current) => ({ ...current, username: e.target.value }))}
              placeholder="VD: admin, ht.nguyen..."
              className="w-full bg-surface border border-rule rounded-sm px-2.5 py-2 text-xs text-ink placeholder:text-faint focus:border-brand"
            />
            <datalist id="user-suggestions">
              {usernames.map((u) => (
                <option key={u} value={u}>
                  {u}
                </option>
              ))}
            </datalist>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-xs text-dim font-medium block">Đường dẫn URI (API)</label>
              <button
                type="button"
                onClick={() => setCustomUriMode(!customUriMode)}
                className="text-xs text-brand hover:underline cursor-pointer font-sans"
              >
                {customUriMode ? 'Chọn danh mục API' : 'Nhập tự do'}
              </button>
            </div>
            {customUriMode ? (
              <input
                value={filters.requestUri}
                onChange={(e) => setFilters((current) => ({ ...current, requestUri: e.target.value }))}
                placeholder="VD: /api/v1/documents..."
                className="w-full bg-surface border border-rule rounded-sm px-2.5 py-2 text-xs text-ink placeholder:text-faint focus:border-brand"
              />
            ) : (
              <select
                value={filters.requestUri}
                onChange={(e) => setFilters((current) => ({ ...current, requestUri: e.target.value }))}
                className="w-full bg-surface border border-rule rounded-sm px-2.5 py-2 text-xs text-ink focus:border-brand cursor-pointer"
              >
                <option value="">-- Tất cả đường dẫn URI (API) --</option>
                {COMMON_ENDPOINTS.map((ep) => (
                  <option key={ep.value} value={ep.value}>
                    {ep.label}
                  </option>
                ))}
              </select>
            )}
          </div>

          <div>
            <label className="text-xs text-dim font-medium block mb-1">Từ ngày</label>
            <input
              type="date"
              value={filters.createdFrom}
              onChange={(e) => setFilters((current) => ({ ...current, createdFrom: e.target.value }))}
              className="w-full bg-surface border border-rule rounded-sm px-2.5 py-2 text-xs text-ink focus:border-brand"
            />
          </div>

          <div>
            <label className="text-xs text-dim font-medium block mb-1">Đến ngày</label>
            <input
              type="date"
              value={filters.createdTo}
              onChange={(e) => setFilters((current) => ({ ...current, createdTo: e.target.value }))}
              className="w-full bg-surface border border-rule rounded-sm px-2.5 py-2 text-xs text-ink focus:border-brand"
            />
          </div>
        </div>

        <div className="flex items-center gap-2 pt-2 border-t border-rule">
          <button
            type="submit"
            className="bg-brand hover:bg-brand-dim text-white text-xs px-4 py-2 rounded-sm font-medium cursor-pointer transition-colors"
          >
            Tìm kiếm
          </button>
          <button
            type="button"
            onClick={handleReset}
            className="bg-surface border border-rule text-dim hover:text-ink text-xs px-3 py-2 rounded-sm cursor-pointer transition-colors"
          >
            Xóa bộ lọc
          </button>
          <button
            type="button"
            onClick={load}
            title="Tải lại nhật ký"
            className="ml-auto bg-surface border border-rule text-dim hover:text-ink text-xs px-3 py-2 rounded-sm cursor-pointer transition-colors"
          >
            Làm mới
          </button>
        </div>
      </form>

      {/* Bảng dữ liệu mật độ Compact và ngăn chi tiết */}
      <div className={`grid gap-4 ${selectedLog ? 'grid-cols-1 lg:grid-cols-3' : 'grid-cols-1'}`}>
        <div className={selectedLog ? 'lg:col-span-2' : ''}>
          <div className="bg-canvas rounded-sm border border-rule overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-xs min-w-[820px]">
                <thead>
                  <tr className="border-b border-rule bg-surface text-dim font-medium">
                    <th className="text-left px-3 py-2.5">Thời gian</th>
                    <th className="text-left px-3 py-2.5">Người dùng</th>
                    <th className="text-left px-3 py-2.5">Phương thức</th>
                    <th className="text-left px-3 py-2.5">Hàm / Controller</th>
                    <th className="text-left px-3 py-2.5">Đường dẫn URI</th>
                    <th className="text-left px-3 py-2.5">Địa chỉ IP</th>
                    <th className="text-left px-3 py-2.5">Thời gian xử lý</th>
                    <th className="text-left px-3 py-2.5">KQ</th>
                    <th className="px-3 py-2.5 text-right">Chi tiết</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-rule/60">
                  {loading ? (
                    <tr>
                      <td colSpan={9} className="p-8 text-center text-faint text-xs">
                        Đang tải nhật ký hệ thống...
                      </td>
                    </tr>
                  ) : filtered.length === 0 ? (
                    <tr>
                      <td colSpan={9} className="p-8 text-center text-faint text-xs">
                        Không có bản ghi nhật ký nào phù hợp.
                      </td>
                    </tr>
                  ) : (
                    filtered.map((log) => {
                      const methodInfo = resolveMethodInfo(log.methodName || log.action, log.resource)
                      const isSelected = selected === log.id

                      return (
                        <tr
                          key={log.id}
                          onClick={() => setSelected(isSelected ? null : log.id)}
                          className={`cursor-pointer transition-colors ${
                            isSelected ? 'bg-brand/5' : 'hover:bg-surface/60'
                          }`}
                        >
                          <td className="px-3 py-2.5 font-mono tabular-nums text-xs text-dim whitespace-nowrap">{log.time}</td>
                          <td className="px-3 py-2.5">
                            <div className="text-ink font-medium">{log.user}</div>
                            {log.email && log.email !== '—' && (
                              <div className="text-faint font-mono text-xs">{log.email}</div>
                            )}
                          </td>
                          <td className="px-3 py-2.5">
                            <StatusBadge variant={methodInfo.variant} showDot={false} className="font-mono font-bold tabular-nums">
                              {methodInfo.httpMethod}
                            </StatusBadge>
                          </td>
                          <td className="px-3 py-2.5 font-mono text-xs text-ink font-semibold max-w-[180px] truncate" title={log.methodName || log.action}>
                            {log.methodName || log.action || '—'}
                          </td>
                          <td className="px-3 py-2.5 text-dim font-mono text-xs max-w-[200px] truncate" title={log.resource}>
                            {log.resource}
                          </td>
                          <td className="px-3 py-2.5 font-mono tabular-nums text-dim text-xs whitespace-nowrap">{log.ip}</td>
                          <td className="px-3 py-2.5 font-mono tabular-nums text-xs whitespace-nowrap">
                            {log.executionTimeMs !== undefined ? (
                              <span className={log.executionTimeMs > 500 ? 'text-warn font-semibold' : 'text-dim'}>
                                {log.executionTimeMs} ms
                              </span>
                            ) : (
                              <span className="text-faint">—</span>
                            )}
                          </td>
                          <td className="px-3 py-2.5">
                            <span
                              className={`w-2 h-2 rounded-full inline-block ${
                                log.status === 'Thành công' ? 'bg-ok' : 'bg-bad'
                              }`}
                              title={log.status}
                            />
                          </td>
                          <td className="px-3 py-2.5 text-right">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation()
                                setSelected(isSelected ? null : log.id)
                              }}
                              className="text-brand hover:underline font-medium text-xs cursor-pointer"
                            >
                              {isSelected ? 'Đóng' : 'Xem'}
                            </button>
                          </td>
                        </tr>
                      )
                    })
                  )}
                </tbody>
              </table>
            </div>

            {!loading && totalPages > 1 && (
              <div className="px-4 py-3 border-t border-rule flex items-center justify-between text-xs bg-surface">
                <span className="text-dim font-mono tabular-nums">
                  Trang {page} / {totalPages}
                </span>
                <div className="flex gap-1.5">
                  <button
                    type="button"
                    disabled={page <= 1}
                    onClick={() => setPage((current) => current - 1)}
                    className="px-3 py-1.5 rounded-sm border border-rule bg-canvas text-dim hover:text-ink disabled:opacity-40 cursor-pointer"
                  >
                    Trước
                  </button>
                  <button
                    type="button"
                    disabled={!totalPages || page >= totalPages}
                    onClick={() => setPage((current) => current + 1)}
                    className="px-3 py-1.5 rounded-sm border border-rule bg-canvas text-dim hover:text-ink disabled:opacity-40 cursor-pointer"
                  >
                    Sau
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Ngăn chi tiết bản ghi */}
        {selectedLog && (
          <div className="bg-canvas border border-rule rounded-sm overflow-hidden flex flex-col self-start">
            <div className="flex items-center justify-between px-5 py-3.5 border-b border-rule bg-surface">
              <div className="flex items-center gap-2 min-w-0">
                {(() => {
                  const mInfo = resolveMethodInfo(selectedLog.methodName || selectedLog.action, selectedLog.resource)
                  return (
                    <>
                      <StatusBadge variant={mInfo.variant} showDot={false} className="font-mono font-bold tabular-nums shrink-0">
                        {mInfo.httpMethod}
                      </StatusBadge>
                      <h3 className="font-display font-semibold text-ink text-sm truncate">
                        {mInfo.actionName} — Chi tiết Audit
                      </h3>
                    </>
                  )
                })()}
              </div>
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="text-dim hover:text-ink p-1 cursor-pointer text-xs font-medium shrink-0"
              >
                Đóng
              </button>
            </div>

            <div className="p-5 space-y-4 text-xs overflow-y-auto max-h-[75vh]">
              <div className="flex items-center justify-between p-2.5 rounded-sm bg-surface border border-rule font-mono tabular-nums text-xs">
                <span className="text-dim truncate max-w-[220px]" title={selectedLog.id}>
                  Mã: {selectedLog.id}
                </span>
                <button
                  type="button"
                  onClick={() => copyToClipboard(selectedLog.id)}
                  className="text-brand hover:underline cursor-pointer text-xs shrink-0 font-sans font-medium"
                >
                  {copiedId ? 'Đã sao chép' : 'Sao chép ID'}
                </button>
              </div>

              <div className="grid grid-cols-2 gap-3 p-3.5 rounded-sm bg-surface border border-rule">
                <div>
                  <span className="text-dim text-xs font-medium block">Thời gian gọi:</span>
                  <span className="text-ink font-mono tabular-nums text-xs font-semibold mt-0.5 block">{selectedLog.time}</span>
                </div>
                <div>
                  <span className="text-dim text-xs font-medium block">Phương thức HTTP:</span>
                  <div className="mt-0.5">
                    {(() => {
                      const info = resolveMethodInfo(selectedLog.methodName || selectedLog.action, selectedLog.resource)
                      return (
                        <StatusBadge variant={info.variant} showDot={false} className="font-mono font-bold tabular-nums">
                          {info.httpMethod}
                        </StatusBadge>
                      )
                    })()}
                  </div>
                </div>
                <div>
                  <span className="text-dim text-xs font-medium block">Hàm / Controller (BE):</span>
                  <span className="font-mono text-ink text-xs font-semibold mt-0.5 block truncate" title={selectedLog.methodName || selectedLog.action}>
                    {selectedLog.methodName || selectedLog.action || '—'}
                  </span>
                </div>
                <div>
                  <span className="text-dim text-xs font-medium block">Tài khoản:</span>
                  <span className="text-ink font-semibold mt-0.5 block">{selectedLog.user}</span>
                </div>
                <div>
                  <span className="text-dim text-xs font-medium block">Địa chỉ IP:</span>
                  <span className="text-ink font-mono tabular-nums text-xs mt-0.5 block">{selectedLog.ip}</span>
                </div>
                <div>
                  <span className="text-dim text-xs font-medium block">Thời gian xử lý:</span>
                  <span className="text-ink font-mono tabular-nums text-xs font-semibold mt-0.5 block">
                    {selectedLog.executionTimeMs !== undefined ? `${selectedLog.executionTimeMs} ms` : '—'}
                  </span>
                </div>
                <div className="col-span-2">
                  <span className="text-dim text-xs font-medium block">Đường dẫn URI (Endpoint):</span>
                  <span className="text-brand font-mono text-xs font-medium break-all mt-0.5 block">
                    {selectedLog.resource}
                  </span>
                </div>
                {selectedLog.userAgent && (
                  <div className="col-span-2">
                    <span className="text-dim text-xs font-medium block">Trình duyệt / Thiết bị (User Agent):</span>
                    <span className="text-dim font-mono text-xs break-all mt-0.5 block bg-canvas p-2 rounded-sm border border-rule">
                      {selectedLog.userAgent}
                    </span>
                  </div>
                )}
                <div>
                  <span className="text-dim text-xs font-medium block">Trạng thái:</span>
                  <div className="mt-1">
                    <StatusBadge variant={selectedLog.status === 'Thành công' ? 'ok' : 'bad'}>
                      {selectedLog.status}
                    </StatusBadge>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
