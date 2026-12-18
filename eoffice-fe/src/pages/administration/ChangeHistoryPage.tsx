// Trang theo dõi lịch sử thay đổi dữ liệu (Change History Log)
import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react'
import { changeHistoryLogsApi } from '../../api/operations.api'
import StatusBadge, { type StatusBadgeVariant } from '../../components/common/StatusBadge'
import { formatDateTime } from '../../utils/format'

export type ChangeData = Record<string, unknown> | string | null | undefined

type ChangeHistoryLog = {
  id?: string
  tableName?: string
  objectId?: string
  action?: string
  changedBy?: string
  changedAt?: string
  createdDate?: string
  createdAt?: string
  sourceService?: string
  beforeData?: ChangeData
  afterData?: ChangeData
  changedFields?: string[] | string
}

const PAGE_SIZE = 20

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

const COMMON_TABLES = [
  { value: 'documents', label: 'Văn bản (documents)' },
  { value: 'user_logins', label: 'Tài khoản người dùng (user_logins)' },
  { value: 'user_infos', label: 'Hồ sơ thông tin cá nhân (user_infos)' },
  { value: 'position_assignments', label: 'Bổ nhiệm kiêm nhiệm (position_assignments)' },
  { value: 'org_nodes', label: 'Đơn vị / Phòng ban (org_nodes)' },
  { value: 'document_books', label: 'Sổ văn bản (document_books)' },
  { value: 'dictionary_items', label: 'Danh mục từ điển (dictionary_items)' },
  { value: 'auto_approval_config', label: 'Cấu hình tự động duyệt (auto_approval_config)' },
]

// Phân tách danh sách tên trường bị thay đổi từ nhiều định dạng backend trả về
function parseChangedFields(val: unknown): string[] {
  if (!val) return []
  if (Array.isArray(val)) return val.map(String)
  if (typeof val === 'string') {
    const trimmed = val.trim()
    if (trimmed.startsWith('[') && trimmed.endsWith(']')) {
      try {
        const parsed = JSON.parse(trimmed)
        if (Array.isArray(parsed)) return parsed.map(String)
      } catch {
        // Bỏ qua lỗi parse JSON và tách theo dấu phẩy
      }
    }
    return trimmed.split(',').map(s => s.trim()).filter(Boolean)
  }
  return [String(val)]
}

// Chuẩn hóa dữ liệu trước/sau thay đổi thành object để hiển thị bảng so sánh
function parseDataJson(data: unknown): Record<string, unknown> | null {
  if (!data) return null
  if (typeof data === 'object' && !Array.isArray(data)) return data as Record<string, unknown>
  if (typeof data === 'string') {
    try {
      const parsed = JSON.parse(data)
      if (typeof parsed === 'object' && parsed !== null && !Array.isArray(parsed)) {
        return parsed
      }
      return { value: parsed }
    } catch {
      return { raw: data }
    }
  }
  return { value: data }
}

// Ánh xạ loại thao tác thay đổi dữ liệu sang biến thể StatusBadge
function getActionBadge(action?: string): { label: string; variant: StatusBadgeVariant } {
  const act = (action || '').toUpperCase()
  if (act === 'INSERT' || act === 'CREATE') {
    return { label: act, variant: 'ok' }
  }
  if (act === 'UPDATE' || act === 'UPDATE_CONFIG' || act === 'PUBLISH') {
    return { label: act, variant: 'accent' }
  }
  if (act === 'DELETE') {
    return { label: act, variant: 'bad' }
  }
  if (act === 'LOCK') {
    return { label: act, variant: 'warn' }
  }
  return { label: act || '-', variant: 'neutral' }
}

function formatLogTimestamp(log?: ChangeHistoryLog | null): string {
  if (!log) return '-'
  return formatDateTime(log.changedAt || log.createdDate || log.createdAt)
}

// Component trang lịch sử thay đổi dữ liệu
export default function ChangeHistoryPage() {
  const [logs, setLogs] = useState<ChangeHistoryLog[]>([])
  const [filters, setFilters] = useState({ tableName: '', objectId: '', changedBy: '', action: '', changedFrom: '', changedTo: '' })
  const [appliedFilters, setAppliedFilters] = useState(filters)
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(0)
  const [totalElements, setTotalElements] = useState<number | null>(null)
  const [selected, setSelected] = useState<ChangeHistoryLog | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  // Nạp danh sách lịch sử thay đổi theo bộ lọc và phân trang
  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const params = {
        tableName: appliedFilters.tableName?.trim() || undefined,
        objectId: appliedFilters.objectId?.trim() || undefined,
        changedBy: appliedFilters.changedBy?.trim() || undefined,
        action: appliedFilters.action?.trim() || undefined,
        changedFrom: toStartOfDayIso(appliedFilters.changedFrom),
        changedTo: toEndOfDayIso(appliedFilters.changedTo),
        page,
        size: PAGE_SIZE,
        sortBy: 'changedAt',
        sortDirection: 'DESC' as const,
      }
      const result = await changeHistoryLogsApi.list(params)
      const resObj = result as unknown as { content?: ChangeHistoryLog[]; items?: ChangeHistoryLog[]; totalPages?: number; totalElements?: number }
      const listData = Array.isArray(result) ? result : resObj?.content ?? resObj?.items ?? []
      setLogs(listData)
      setTotalPages(resObj?.totalPages ?? (Array.isArray(result) ? 1 : 0))
      setTotalElements(resObj?.totalElements ?? listData.length)
    } catch (err: unknown) {
      const errMsg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message
      setError(errMsg ? `Lỗi máy chủ: ${errMsg}` : 'Không thể tải lịch sử thay đổi từ máy chủ.')
    } finally {
      setLoading(false)
    }
  }, [page, appliedFilters])

  useEffect(() => { void load() }, [load])

  const updateFilter = (key: keyof typeof filters, value: string) => setFilters(current => ({ ...current, [key]: value }))
  const apply = (e?: FormEvent) => {
    if (e) e.preventDefault()
    setPage(1)
    setAppliedFilters({ ...filters })
  }
  const reset = () => {
    const empty = { tableName: '', objectId: '', changedBy: '', action: '', changedFrom: '', changedTo: '' }
    setFilters(empty)
    setPage(1)
    setAppliedFilters(empty)
  }

  // Lọc bổ sung phía client kết hợp với dữ liệu backend trả về
  const filteredLogs = useMemo(() => {
    return logs.filter((log) => {
      if (appliedFilters.tableName) {
        if (!log.tableName || log.tableName.toLowerCase() !== appliedFilters.tableName.toLowerCase()) {
          return false
        }
      }
      if (appliedFilters.action) {
        if (!log.action || log.action.toUpperCase() !== appliedFilters.action.toUpperCase()) {
          return false
        }
      }
      if (appliedFilters.objectId?.trim()) {
        const q = appliedFilters.objectId.trim().toLowerCase()
        if (!log.objectId || !String(log.objectId).toLowerCase().includes(q)) {
          return false
        }
      }
      if (appliedFilters.changedBy?.trim()) {
        const q = appliedFilters.changedBy.trim().toLowerCase()
        if (!log.changedBy || !log.changedBy.toLowerCase().includes(q)) {
          return false
        }
      }
      if (appliedFilters.changedFrom) {
        const logDateStr = (log.changedAt || log.createdDate || log.createdAt)?.slice(0, 10)
        if (logDateStr && logDateStr < appliedFilters.changedFrom) {
          return false
        }
      }
      if (appliedFilters.changedTo) {
        const logDateStr = (log.changedAt || log.createdDate || log.createdAt)?.slice(0, 10)
        if (logDateStr && logDateStr > appliedFilters.changedTo) {
          return false
        }
      }
      return true
    })
  }, [logs, appliedFilters])

  const hasActiveFilter = Boolean(
    appliedFilters.tableName ||
    appliedFilters.action ||
    appliedFilters.objectId?.trim() ||
    appliedFilters.changedBy?.trim() ||
    appliedFilters.changedFrom ||
    appliedFilters.changedTo
  )

  const changedFieldsList = selected ? parseChangedFields(selected.changedFields) : []
  const beforeObj = selected ? parseDataJson(selected.beforeData) : null
  const afterObj = selected ? parseDataJson(selected.afterData) : null

  const allFieldKeys = Array.from(new Set([
    ...changedFieldsList,
    ...(beforeObj ? Object.keys(beforeObj) : []),
    ...(afterObj ? Object.keys(afterObj) : []),
  ]))

  return (
    <div className="p-6 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
        <div>
          <h1 className="font-display font-bold text-ink text-lg">Lịch sử thay đổi dữ liệu</h1>
          <p className="text-dim text-xs mt-0.5">
            Theo dõi chi tiết thay đổi dữ liệu (INSERT, UPDATE, DELETE) của các thực thể trong hệ thống
          </p>
        </div>
        <div className="flex items-center gap-2">
          {hasActiveFilter ? (
            <span className="text-xs text-brand bg-brand/5 border border-brand/30 px-2.5 py-1 rounded-sm font-mono tabular-nums">
              Khớp lọc: <strong className="text-ink font-semibold">{filteredLogs.length}</strong> / {logs.length} bản ghi
            </span>
          ) : totalElements !== null && !loading ? (
            <span className="text-xs text-dim bg-surface border border-rule px-2.5 py-1 rounded-sm font-mono tabular-nums">
              Tổng số: <strong className="text-ink font-semibold">{totalElements}</strong> bản ghi
            </span>
          ) : null}
        </div>
      </div>

      {/* Bộ lọc */}
      <form onSubmit={apply} className="bg-canvas border border-rule rounded-sm p-4 space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
          <div>
            <label className="text-xs text-dim font-medium block mb-1">Tên bảng (Entity)</label>
            <select
              value={filters.tableName}
              onChange={event => updateFilter('tableName', event.target.value)}
              className="w-full bg-surface border border-rule rounded-sm px-3 py-2 text-xs text-ink focus:border-brand cursor-pointer"
            >
              <option value="">-- Tất cả bảng / thực thể --</option>
              {COMMON_TABLES.map(t => (
                <option key={t.value} value={t.value}>{t.label}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="text-xs text-dim font-medium block mb-1">Hành động</label>
            <select
              value={filters.action}
              onChange={event => updateFilter('action', event.target.value)}
              className="w-full bg-surface border border-rule rounded-sm px-3 py-2 text-xs text-ink focus:border-brand cursor-pointer"
            >
              <option value="">-- Tất cả hành động --</option>
              <option value="INSERT">Tạo mới (INSERT)</option>
              <option value="UPDATE">Cập nhật (UPDATE)</option>
              <option value="DELETE">Xóa dữ liệu (DELETE)</option>
            </select>
          </div>

          <div>
            <label className="text-xs text-dim font-medium block mb-1">Mã / ID đối tượng</label>
            <input
              value={filters.objectId}
              onChange={event => updateFilter('objectId', event.target.value)}
              placeholder="VD: 105, D-2026-001..."
              className="w-full bg-surface border border-rule rounded-sm px-3 py-2 text-xs text-ink placeholder:text-faint focus:border-brand"
            />
          </div>

          <div>
            <label className="text-xs text-dim font-medium block mb-1">Người thực hiện</label>
            <input
              value={filters.changedBy}
              onChange={event => updateFilter('changedBy', event.target.value)}
              placeholder="VD: admin, vanthu..."
              className="w-full bg-surface border border-rule rounded-sm px-3 py-2 text-xs text-ink placeholder:text-faint focus:border-brand"
            />
          </div>

          <div>
            <label className="text-xs text-dim font-medium block mb-1">Từ ngày</label>
            <input
              type="date"
              value={filters.changedFrom}
              onChange={event => updateFilter('changedFrom', event.target.value)}
              className="w-full bg-surface border border-rule rounded-sm px-3 py-2 text-xs text-ink focus:border-brand"
            />
          </div>

          <div>
            <label className="text-xs text-dim font-medium block mb-1">Đến ngày</label>
            <input
              type="date"
              value={filters.changedTo}
              onChange={event => updateFilter('changedTo', event.target.value)}
              className="w-full bg-surface border border-rule rounded-sm px-3 py-2 text-xs text-ink focus:border-brand"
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
            onClick={reset}
            className="bg-surface border border-rule text-dim hover:text-ink text-xs px-3 py-2 rounded-sm cursor-pointer transition-colors"
          >
            Xóa bộ lọc
          </button>
          <button
            type="button"
            onClick={() => void load()}
            title="Tải lại danh sách"
            className="ml-auto bg-surface border border-rule text-dim hover:text-ink text-xs px-3 py-2 rounded-sm cursor-pointer transition-colors"
          >
            Làm mới
          </button>
        </div>
      </form>

      {error && (
        <div className="p-3 bg-bad/5 border border-bad/30 rounded-sm text-bad text-xs flex items-center gap-2">
          <span>{error}</span>
        </div>
      )}

      {/* Bảng dữ liệu mật độ Compact */}
      <section className="bg-canvas border border-rule rounded-sm overflow-hidden">
        {loading ? (
          <p className="p-8 text-center text-faint text-xs">Đang tải lịch sử thay đổi từ máy chủ...</p>
        ) : filteredLogs.length === 0 ? (
          <p className="p-8 text-center text-faint text-xs">Không có bản ghi lịch sử nào phù hợp.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[800px] text-left text-xs">
              <thead className="bg-surface border-b border-rule text-dim font-medium">
                <tr>
                  <th className="px-3 py-2.5">Thời gian</th>
                  <th className="px-3 py-2.5">Bảng (Entity)</th>
                  <th className="px-3 py-2.5">ID Đối tượng</th>
                  <th className="px-3 py-2.5">Người thực hiện</th>
                  <th className="px-3 py-2.5">Dịch vụ (Source)</th>
                  <th className="px-3 py-2.5">Hành động</th>
                  <th className="px-3 py-2.5 text-right">Chi tiết</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-rule/60">
                {filteredLogs.map((log, index) => {
                  const badge = getActionBadge(log.action)
                  return (
                    <tr
                      key={log.id ?? index}
                      onClick={() => setSelected(log)}
                      className="cursor-pointer hover:bg-surface/60 transition-colors"
                    >
                      <td className="px-3 py-2.5 text-dim font-mono tabular-nums text-xs whitespace-nowrap">
                        {formatLogTimestamp(log)}
                      </td>
                      <td className="px-3 py-2.5 font-mono font-medium text-ink">
                        {log.tableName ?? '-'}
                      </td>
                      <td className="px-3 py-2.5 font-mono tabular-nums text-dim">
                        {log.objectId ? `#${log.objectId}` : '-'}
                      </td>
                      <td className="px-3 py-2.5 text-ink font-medium">
                        {log.changedBy ?? '-'}
                      </td>
                      <td className="px-3 py-2.5 text-dim font-mono text-xs">
                        {log.sourceService || 'eoffice-be'}
                      </td>
                      <td className="px-3 py-2.5">
                        <StatusBadge variant={badge.variant} showDot={false} className="font-mono font-bold">
                          {badge.label}
                        </StatusBadge>
                      </td>
                      <td className="px-3 py-2.5 text-right">
                        <button
                          type="button"
                          onClick={(e) => { e.stopPropagation(); setSelected(log) }}
                          className="text-brand hover:underline font-medium cursor-pointer text-xs"
                        >
                          Xem chi tiết
                        </button>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Phân trang */}
      {!loading && totalPages > 1 && (
        <div className="flex items-center justify-between text-xs">
          <span className="text-dim font-mono tabular-nums">
            Trang {page} / {totalPages}
          </span>
          <div className="flex gap-2">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage(current => current - 1)}
              className="bg-surface border border-rule text-dim hover:text-ink px-3 py-1.5 rounded-sm disabled:opacity-40 cursor-pointer"
            >
              Trước
            </button>
            <button
              type="button"
              disabled={page >= totalPages}
              onClick={() => setPage(current => current + 1)}
              className="bg-surface border border-rule text-dim hover:text-ink px-3 py-1.5 rounded-sm disabled:opacity-40 cursor-pointer"
            >
              Sau
            </button>
          </div>
        </div>
      )}

      {/* Hộp thoại so sánh chi tiết trước và sau thay đổi */}
      {selected && (
        <div className="fixed inset-0 bg-ink/40 flex items-center justify-center z-50 p-4">
          <div className="bg-canvas border border-rule rounded-sm w-full max-w-3xl overflow-hidden flex flex-col max-h-[85vh]">
            <div className="flex items-center justify-between px-6 py-4 border-b border-rule shrink-0">
              <div className="flex items-center gap-2 min-w-0">
                {(() => {
                  const b = getActionBadge(selected.action)
                  return (
                    <StatusBadge variant={b.variant} showDot={false} className="font-mono font-bold shrink-0">
                      {b.label}
                    </StatusBadge>
                  )
                })()}
                <h2 className="font-display font-semibold text-ink text-sm truncate">
                  Chi tiết thay đổi bảng <span className="font-mono text-brand">[{selected.tableName}]</span> (ID: #{selected.objectId})
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="text-dim hover:text-ink p-1 cursor-pointer text-xs font-medium shrink-0"
              >
                Đóng
              </button>
            </div>

            <div className="p-6 space-y-4 overflow-y-auto text-xs">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-surface p-3.5 rounded-sm border border-rule">
                <div>
                  <span className="text-xs text-dim font-medium block">Người thay đổi:</span>
                  <span className="font-semibold text-ink mt-0.5 block">{selected.changedBy || '-'}</span>
                </div>
                <div>
                  <span className="text-xs text-dim font-medium block">Thời gian:</span>
                  <span className="font-mono tabular-nums text-ink text-xs mt-0.5 block">
                    {formatLogTimestamp(selected)}
                  </span>
                </div>
                <div>
                  <span className="text-xs text-dim font-medium block">Tên bảng (Entity):</span>
                  <span className="font-mono text-brand text-xs mt-0.5 block">{selected.tableName || '-'}</span>
                </div>
                <div>
                  <span className="text-xs text-dim font-medium block">ID đối tượng:</span>
                  <span className="font-mono tabular-nums text-ink text-xs mt-0.5 block">#{selected.objectId || '-'}</span>
                </div>
                <div>
                  <span className="text-xs text-dim font-medium block">Hệ thống nguồn:</span>
                  <span className="font-mono text-dim text-xs mt-0.5 block">{selected.sourceService || 'eoffice-be'}</span>
                </div>
                <div>
                  <span className="text-xs text-dim font-medium block">Mã bản ghi Log:</span>
                  <span className="font-mono tabular-nums text-dim text-xs mt-0.5 block truncate" title={selected.id}>
                    {selected.id || '-'}
                  </span>
                </div>
              </div>

              <div>
                <span className="text-xs text-dim font-medium mb-1.5 block">Các trường bị thay đổi (Changed Fields):</span>
                {changedFieldsList.length > 0 ? (
                  <div className="flex flex-wrap gap-1.5">
                    {changedFieldsList.map(field => (
                      <span key={field} className="px-2 py-0.5 rounded-sm bg-brand/5 border border-brand/30 text-brand font-mono text-xs font-semibold">
                        {field}
                      </span>
                    ))}
                  </div>
                ) : (
                  <span className="text-dim text-xs italic">Không có danh sách trường cụ thể</span>
                )}
              </div>

              <div>
                <span className="text-xs text-dim font-medium mb-2 block">So sánh dữ liệu Trước / Sau (Before / After):</span>
                {allFieldKeys.length > 0 ? (
                  <div className="border border-rule rounded-sm overflow-hidden">
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs min-w-[520px]">
                        <thead className="bg-surface border-b border-rule text-dim font-medium">
                          <tr>
                            <th className="px-3 py-2.5 w-1/4">Tên trường (Field)</th>
                            <th className="px-3 py-2.5 w-[37.5%] text-bad">Dữ liệu trước (Before)</th>
                            <th className="px-3 py-2.5 w-[37.5%] text-ok">Dữ liệu sau (After)</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-rule/60 font-mono text-xs">
                          {allFieldKeys.map(key => {
                            const isChanged = changedFieldsList.includes(key)
                            const beforeVal = beforeObj ? beforeObj[key] : undefined
                            const afterVal = afterObj ? afterObj[key] : undefined

                            const renderVal = (val: unknown) => {
                              if (val === undefined || val === null || val === '') {
                                return <span className="text-faint italic font-sans">—</span>
                              }
                              if (typeof val === 'object') {
                                if (Array.isArray(val)) {
                                  return val.length > 0
                                    ? val.map(item => (typeof item === 'object' && item !== null ? Object.values(item as Record<string, unknown>).join(', ') : String(item))).join('; ')
                                    : 'Trống'
                                }
                                return Object.entries(val as Record<string, unknown>)
                                  .map(([k, v]) => `${k}: ${typeof v === 'object' && v !== null ? '...' : String(v)}`)
                                  .join(', ')
                              }
                              return String(val)
                            }

                            return (
                              <tr key={key} className={isChanged ? 'bg-brand/5' : ''}>
                                <td className="px-3 py-2.5 text-ink font-semibold">
                                  {key} {isChanged && <span className="text-brand text-xs font-sans ml-1 font-normal" title="Trường đã thay đổi">(Thay đổi)</span>}
                                </td>
                                <td className="px-3 py-2.5 text-dim break-all bg-bad/5">
                                  {renderVal(beforeVal)}
                                </td>
                                <td className="px-3 py-2.5 text-ink break-all bg-ok/5 font-medium">
                                  {renderVal(afterVal)}
                                </td>
                              </tr>
                            )
                          })}
                        </tbody>
                      </table>
                    </div>
                  </div>
                ) : (
                  <div className="p-4 bg-surface rounded-sm border border-rule text-center text-dim text-xs">
                    Không có thông tin trường thay đổi chi tiết dạng đối tượng.
                  </div>
                )}
              </div>
            </div>

            <div className="flex justify-end px-6 py-3 border-t border-rule bg-surface shrink-0">
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="px-4 py-2 bg-brand text-white text-xs font-medium rounded-sm hover:bg-brand-dim cursor-pointer transition-colors"
              >
                Đóng chi tiết
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
