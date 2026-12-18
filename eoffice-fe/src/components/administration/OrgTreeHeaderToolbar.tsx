// Thanh thống kê tổng quan và bộ lọc cho cơ cấu tổ chức đơn vị
import { useMemo } from 'react'
import type { OrgNode } from '../../api/types'
import StatusBadge from '../common/StatusBadge'
import { normalizeTypeCd } from './orgTreeConstants'

export interface OrgTreeHeaderToolbarProps {
  rawNodes: OrgNode[]
  search: string
  setSearch: (v: string) => void
  typeFilter: string
  setTypeFilter: (v: string) => void
  levelFilter: 'all' | '1' | '2' | '3'
  setLevelFilter: (v: 'all' | '1' | '2' | '3') => void
  viewMode: 'table' | 'tree'
  setViewMode: (v: 'table' | 'tree') => void
  loading: boolean
  onReload: () => void
  onAddRoot: () => void
  onResetPage: () => void
}

// Hiển thị thẻ đếm theo cấp đơn vị và thanh công cụ lọc / chuyển chế độ xem
export default function OrgTreeHeaderToolbar({
  rawNodes,
  search,
  setSearch,
  typeFilter,
  setTypeFilter,
  levelFilter,
  setLevelFilter,
  viewMode,
  setViewMode,
  loading,
  onReload,
  onAddRoot,
  onResetPage,
}: OrgTreeHeaderToolbarProps) {
  const rootUnitsCount = useMemo(() => rawNodes.filter((n) => !n.parentId).length, [rawNodes])

  return (
    <div className="space-y-4">
      {/* Thẻ thống kê tổng quan */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="bg-canvas border border-rule rounded-sm p-3 flex items-center justify-between">
          <div>
            <div className="text-dim text-xs font-medium">Tổng số đơn vị</div>
            <div className="text-ink font-bold tabular-nums text-lg mt-0.5">{rawNodes.length}</div>
          </div>
          <StatusBadge variant="accent" showDot={false} className="font-mono font-bold">TOTAL</StatusBadge>
        </div>
        <div className="bg-canvas border border-rule rounded-sm p-3 flex items-center justify-between">
          <div>
            <div className="text-dim text-xs font-medium">Đơn vị cấp gốc (1)</div>
            <div className="text-ink font-bold tabular-nums text-lg mt-0.5">{rootUnitsCount}</div>
          </div>
          <StatusBadge variant="neutral" showDot={false} className="font-mono font-bold">CẤP 1</StatusBadge>
        </div>
        <div className="bg-canvas border border-rule rounded-sm p-3 flex items-center justify-between">
          <div>
            <div className="text-dim text-xs font-medium">Phòng / Ban / Khoa</div>
            <div className="text-ink font-bold tabular-nums text-lg mt-0.5">
              {
                rawNodes.filter((n) =>
                  ['phong', 'khoa', 'department', 'faculty', 'trung-tam', 'center'].includes(
                    normalizeTypeCd(n.typeCd)
                  )
                ).length
              }
            </div>
          </div>
          <StatusBadge variant="accent" showDot={false} className="font-mono font-bold">CẤP 2</StatusBadge>
        </div>
        <div className="bg-canvas border border-rule rounded-sm p-3 flex items-center justify-between">
          <div>
            <div className="text-dim text-xs font-medium">Tổ / Ban / Ngành</div>
            <div className="text-ink font-bold tabular-nums text-lg mt-0.5">
              {
                rawNodes.filter((n) =>
                  ['to', 'team', 'nganh', 'major'].includes(normalizeTypeCd(n.typeCd))
                ).length
              }
            </div>
          </div>
          <StatusBadge variant="ok" showDot={false} className="font-mono font-bold">CẤP 3+</StatusBadge>
        </div>
      </div>

      {/* Thanh bộ lọc và chuyển đổi chế độ xem */}
      <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3 bg-canvas border border-rule rounded-sm p-3.5">
        <div className="flex flex-wrap items-center gap-2 flex-1">
          <div className="relative flex-1 min-w-[220px] max-w-sm">
            <input
              value={search}
              onChange={(e) => {
                setSearch(e.target.value)
                onResetPage()
              }}
              placeholder="Tìm kiếm mã, tên đơn vị..."
              className="w-full bg-surface border border-rule rounded-sm pl-8 pr-3 py-1.5 text-xs text-ink placeholder:text-faint focus:border-brand"
            />
            <svg
              className="w-3.5 h-3.5 text-faint absolute left-2.5 top-2.5"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
          </div>

          <select
            value={typeFilter}
            onChange={(e) => {
              setTypeFilter(e.target.value)
              onResetPage()
            }}
            className="bg-surface border border-rule rounded-sm px-2.5 py-1.5 text-xs text-ink focus:border-brand"
          >
            <option value="all">Tất cả loại đơn vị</option>
            <option value="truong">Trường</option>
            <option value="bgh">Ban Giám hiệu</option>
            <option value="phong">Phòng ban chức năng</option>
            <option value="khoa">Khoa đào tạo</option>
            <option value="trung-tam">Trung tâm</option>
            <option value="nganh">Ngành đào tạo</option>
            <option value="to">Tổ / Ban chuyên môn</option>
          </select>

          <select
            value={levelFilter}
            onChange={(e) => {
              setLevelFilter(e.target.value as 'all' | '1' | '2' | '3')
              onResetPage()
            }}
            className="bg-surface border border-rule rounded-sm px-2.5 py-1.5 text-xs text-ink focus:border-brand"
          >
            <option value="all">Tất cả cấp bậc</option>
            <option value="1">Cấp 1 (Đơn vị gốc)</option>
            <option value="2">Cấp 2 (Phòng / Khoa / TT)</option>
            <option value="3">Cấp 3+ (Tổ / Bộ môn / Ngành)</option>
          </select>
        </div>

        <div className="flex items-center gap-2 shrink-0 flex-wrap">
          <div className="flex bg-surface border border-rule rounded-sm p-0.5">
            <button
              type="button"
              onClick={() => setViewMode('table')}
              className={`px-3 py-1 text-xs font-medium rounded-sm transition-colors cursor-pointer flex items-center gap-1.5 ${
                viewMode === 'table' ? 'bg-brand text-white' : 'text-dim hover:text-ink'
              }`}
            >
              <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 10h16M4 14h16M4 18h16" />
              </svg>
              Dạng Danh sách
            </button>
            <button
              type="button"
              onClick={() => setViewMode('tree')}
              className={`px-3 py-1 text-xs font-medium rounded-sm transition-colors cursor-pointer flex items-center gap-1.5 ${
                viewMode === 'tree' ? 'bg-brand text-white' : 'text-dim hover:text-ink'
              }`}
            >
              <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-6l-2-2H5a2 2 0 00-2 2z" />
              </svg>
              Sơ đồ cây
            </button>
          </div>

          <button
            type="button"
            onClick={onReload}
            className="p-1.5 bg-surface border border-rule rounded-sm text-dim hover:text-ink cursor-pointer"
            title="Tải lại dữ liệu từ máy chủ"
          >
            <svg
              className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`}
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={2}
            >
              <path strokeLinecap="round" strokeLinejoin="round" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
            </svg>
          </button>

          <button
            type="button"
            onClick={onAddRoot}
            className="bg-brand hover:bg-brand-dim text-white text-xs font-medium px-3.5 py-1.5 rounded-sm flex items-center gap-1.5 transition-colors cursor-pointer shrink-0"
          >
            <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
            </svg>
            + Thêm đơn vị mới
          </button>
        </div>
      </div>
    </div>
  )
}

