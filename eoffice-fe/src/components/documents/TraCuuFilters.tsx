// Component bộ lọc đa chiều cho màn hình tra cứu văn bản
import type { FlatOrgNodeOption } from '../../utils/orgNodes'
import type { DocumentBookItem } from '../../pages/administration/DocumentBooksPage'

export interface TraCuuFiltersProps {
  keyword: string
  setKeyword: (val: string) => void
  documentTypeCd: string
  setDocumentTypeCd: (val: string) => void
  statusCd: string
  setStatusCd: (val: string) => void
  orgNodeId: string
  setOrgNodeId: (val: string) => void
  bookId: string
  setBookId: (val: string) => void
  urgencyLevel: string
  setUrgencyLevel: (val: string) => void
  securityLevel: string
  setSecurityLevel: (val: string) => void
  fromDate: string
  setFromDate: (val: string) => void
  toDate: string
  setToDate: (val: string) => void
  sortBy: 'createdDate' | 'issueDate' | 'title' | 'officialNumber'
  setSortBy: (val: 'createdDate' | 'issueDate' | 'title' | 'officialNumber') => void
  sortDirection: 'DESC' | 'ASC'
  setSortDirection: (val: 'DESC' | 'ASC') => void
  showAdvanced: boolean
  setShowAdvanced: (val: boolean) => void
  activeFiltersCount: number
  docTypes: { itemCd: string; nameVn: string }[]
  orgNodes: FlatOrgNodeOption[]
  books: DocumentBookItem[]
  allStatusOptions: { code: string; label: string; badgeClass: string }[]
  onExecuteSearch: () => void
  onResetFilters: () => void
  onApplyDatePreset: (preset: 'TODAY' | '7_DAYS' | 'THIS_MONTH' | 'THIS_YEAR' | 'ALL_TIME') => void
}

export default function TraCuuFilters({
  keyword,
  setKeyword,
  documentTypeCd,
  setDocumentTypeCd,
  statusCd,
  setStatusCd,
  orgNodeId,
  setOrgNodeId,
  bookId,
  setBookId,
  urgencyLevel,
  setUrgencyLevel,
  securityLevel,
  setSecurityLevel,
  fromDate,
  setFromDate,
  toDate,
  setToDate,
  sortBy,
  setSortBy,
  sortDirection,
  setSortDirection,
  showAdvanced,
  setShowAdvanced,
  activeFiltersCount,
  docTypes,
  orgNodes,
  books,
  allStatusOptions,
  onExecuteSearch,
  onResetFilters,
  onApplyDatePreset,
}: TraCuuFiltersProps) {
  return (
    <section className="bg-canvas border border-rule rounded-sm p-5 space-y-4">
      {/* Thanh tìm kiếm chính */}
      <div className="flex items-center gap-3 flex-wrap sm:flex-nowrap">
        <div className="relative flex-1 min-w-[260px]">
          <input
            type="text"
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && void onExecuteSearch()}
            placeholder="Nhập số hiệu (150/QĐ...), tiêu đề, trích yếu, người ký, mã dự thảo..."
            className="w-full bg-canvas border border-rule rounded-sm pl-9 pr-8 py-2 text-xs text-ink focus:border-brand"
          />
          <svg
            className="w-4 h-4 text-faint absolute left-3 top-2.5"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth={2}
          >
            <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
          {keyword && (
            <button
              type="button"
              onClick={() => setKeyword('')}
              className="absolute right-3 top-2 text-faint hover:text-ink text-xs cursor-pointer font-medium"
            >
              x
            </button>
          )}
        </div>

        {/* Bộ lọc nhanh theo loại và trạng thái */}
        <select
          value={documentTypeCd}
          onChange={(e) => setDocumentTypeCd(e.target.value)}
          className="bg-canvas border border-rule rounded-sm px-3 py-2 text-xs text-ink focus:border-brand cursor-pointer shrink-0"
        >
          <option value="">-- Tất cả loại văn bản --</option>
          {docTypes.map((dt) => (
            <option key={dt.itemCd} value={dt.itemCd}>
              {dt.nameVn} ({dt.itemCd})
            </option>
          ))}
        </select>

        <select
          value={statusCd}
          onChange={(e) => setStatusCd(e.target.value)}
          className="bg-canvas border border-rule rounded-sm px-3 py-2 text-xs text-ink focus:border-brand cursor-pointer shrink-0"
        >
          {allStatusOptions.map((st) => (
            <option key={st.code} value={st.code}>
              {st.label}
            </option>
          ))}
        </select>

        <button
          type="button"
          onClick={() => void onExecuteSearch()}
          className="bg-brand hover:bg-brand-dim text-white text-xs font-semibold px-4 py-2 rounded-sm transition-colors cursor-pointer shrink-0 flex items-center gap-1.5"
        >
          <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
          Tìm kiếm
        </button>

        <button
          type="button"
          onClick={() => setShowAdvanced(!showAdvanced)}
          className={`px-3.5 py-2 rounded-sm border text-xs font-medium transition-colors cursor-pointer flex items-center gap-1.5 shrink-0 ${
            showAdvanced || activeFiltersCount > 3
              ? 'bg-brand/5 border-brand text-brand'
              : 'bg-surface border-rule text-dim hover:text-ink'
          }`}
        >
          <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 6V4m0 2a2 2 0 100 4m0-4a2 2 0 110 4m-6 8a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4m6 6v10m6-2a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4" />
          </svg>
          <span>{showAdvanced ? 'Thu gọn bộ lọc' : 'Bộ lọc nâng cao'}</span>
          {activeFiltersCount > 0 && (
            <span className="w-5 h-5 rounded-full bg-brand text-white text-[10px] flex items-center justify-center font-bold tabular-nums">
              {activeFiltersCount}
            </span>
          )}
        </button>
      </div>

      {/* Lưới bộ lọc nâng cao */}
      {showAdvanced && (
        <div className="pt-4 border-t border-rule space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3 text-xs">
            {/* Đơn vị ban hành */}
            <div>
              <label className="block text-[11px] font-medium text-dim mb-1">Đơn vị ban hành / Phụ trách</label>
              <select
                value={orgNodeId}
                onChange={(e) => setOrgNodeId(e.target.value)}
                className="w-full bg-canvas border border-rule rounded-sm px-3 py-2 text-ink focus:border-brand cursor-pointer"
              >
                <option value="">-- Tất cả đơn vị --</option>
                {orgNodes.map((org) => (
                  <option key={org.id} value={org.id}>
                    {org.displayName || `${org.prefix || ''}${org.nameVn || org.name} (${org.code})`}
                  </option>
                ))}
              </select>
            </div>

            {/* Sổ văn bản */}
            <div>
              <label className="block text-[11px] font-medium text-dim mb-1">Sổ văn bản</label>
              <select
                value={bookId}
                onChange={(e) => setBookId(e.target.value)}
                className="w-full bg-canvas border border-rule rounded-sm px-3 py-2 text-ink focus:border-brand cursor-pointer"
              >
                <option value="">-- Tất cả các sổ --</option>
                {books.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.bookName ?? b.name} ({b.year})
                  </option>
                ))}
              </select>
            </div>

            {/* Mức độ khẩn */}
            <div>
              <label className="block text-[11px] font-medium text-dim mb-1">Mức độ khẩn (Urgency)</label>
              <select
                value={urgencyLevel}
                onChange={(e) => setUrgencyLevel(e.target.value)}
                className="w-full bg-canvas border border-rule rounded-sm px-3 py-2 text-ink focus:border-brand cursor-pointer"
              >
                <option value="">-- Tất cả độ khẩn --</option>
                <option value="NORMAL">Bình thường (NORMAL)</option>
                <option value="URGENT">Khẩn (URGENT)</option>
                <option value="TOP_URGENT">Thượng khẩn / Hỏa tốc (TOP_URGENT)</option>
              </select>
            </div>

            {/* Mức độ bảo mật */}
            <div>
              <label className="block text-[11px] font-medium text-dim mb-1">Mức độ bảo mật (Security)</label>
              <select
                value={securityLevel}
                onChange={(e) => setSecurityLevel(e.target.value)}
                className="w-full bg-canvas border border-rule rounded-sm px-3 py-2 text-ink focus:border-brand cursor-pointer"
              >
                <option value="">-- Tất cả độ mật --</option>
                <option value="NORMAL">Bình thường (Công khai)</option>
                <option value="CONFIDENTIAL">Mật (CONFIDENTIAL)</option>
                <option value="SECRET">Tuyệt mật (SECRET)</option>
              </select>
            </div>

            {/* Từ ngày */}
            <div>
              <label className="block text-[11px] font-medium text-dim mb-1">Từ ngày</label>
              <input
                type="date"
                value={fromDate}
                onChange={(e) => setFromDate(e.target.value)}
                className="w-full bg-canvas border border-rule rounded-sm px-3 py-2 text-ink focus:border-brand tabular-nums"
              />
            </div>

            {/* Đến ngày */}
            <div>
              <label className="block text-[11px] font-medium text-dim mb-1">Đến ngày</label>
              <input
                type="date"
                value={toDate}
                onChange={(e) => setToDate(e.target.value)}
                className="w-full bg-canvas border border-rule rounded-sm px-3 py-2 text-ink focus:border-brand tabular-nums"
              />
            </div>
          </div>

          {/* Mốc thời gian nhanh & Sắp xếp */}
          <div className="flex items-center justify-between gap-3 flex-wrap pt-2 border-t border-rule text-xs">
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="text-dim text-[11px] font-medium mr-1">Mốc thời gian nhanh:</span>
              {[
                { key: 'ALL_TIME', label: 'Tất cả' },
                { key: 'TODAY', label: 'Hôm nay' },
                { key: '7_DAYS', label: '7 ngày qua' },
                { key: 'THIS_MONTH', label: 'Tháng này' },
                { key: 'THIS_YEAR', label: `Năm ${new Date().getFullYear()}` },
              ].map((p) => (
                <button
                  key={p.key}
                  type="button"
                  onClick={() => onApplyDatePreset(p.key as Parameters<typeof onApplyDatePreset>[0])}
                  className="px-2.5 py-1 bg-surface hover:bg-surface-dim border border-rule rounded-sm text-[11px] text-dim hover:text-ink cursor-pointer"
                >
                  {p.label}
                </button>
              ))}
            </div>

            {/* Sắp xếp */}
            <div className="flex items-center gap-2">
              <span className="text-dim text-[11px] font-medium">Sắp xếp:</span>
              <select
                value={`${sortBy}_${sortDirection}`}
                onChange={(e) => {
                  const [f, d] = e.target.value.split('_')
                  setSortBy(f as typeof sortBy)
                  setSortDirection(d as typeof sortDirection)
                }}
                className="bg-canvas border border-rule rounded-sm px-2.5 py-1 text-xs text-ink focus:border-brand cursor-pointer"
              >
                <option value="createdDate_DESC">Mới nhất trước</option>
                <option value="createdDate_ASC">Cũ nhất trước</option>
                <option value="issueDate_DESC">Ngày ban hành mới nhất</option>
                <option value="title_ASC">Tiêu đề (A - Z)</option>
                <option value="title_DESC">Tiêu đề (Z - A)</option>
                <option value="officialNumber_ASC">Số hiệu tăng dần</option>
                <option value="officialNumber_DESC">Số hiệu giảm dần</option>
              </select>
            </div>
          </div>
        </div>
      )}

      {/* Thẻ hiển thị các bộ lọc đang kích hoạt */}
      {activeFiltersCount > 0 && (
        <div className="flex items-center gap-2 flex-wrap pt-2 border-t border-rule text-xs">
          <span className="text-faint text-[11px] font-medium">Đang lọc theo:</span>

          {keyword && (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-sm bg-brand/5 text-brand border border-brand/30 text-[11px]">
              Từ khóa: "{keyword}"
              <button type="button" onClick={() => setKeyword('')} className="hover:text-ink cursor-pointer font-bold ml-1">x</button>
            </span>
          )}

          {documentTypeCd && (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-sm bg-brand/5 text-brand border border-brand/30 text-[11px]">
              Loại: {docTypes.find((d) => d.itemCd === documentTypeCd)?.nameVn || documentTypeCd}
              <button type="button" onClick={() => setDocumentTypeCd('')} className="hover:text-ink cursor-pointer font-bold ml-1">x</button>
            </span>
          )}

          {statusCd !== 'ALL' && (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-sm bg-brand/5 text-brand border border-brand/30 text-[11px]">
              Trạng thái: {allStatusOptions.find((s) => s.code === statusCd)?.label || statusCd}
              <button type="button" onClick={() => setStatusCd('ALL')} className="hover:text-ink cursor-pointer font-bold ml-1">x</button>
            </span>
          )}

          {orgNodeId && (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-sm bg-brand/5 text-brand border border-brand/30 text-[11px]">
              Đơn vị: {orgNodes.find((o) => Number(o.id) === Number(orgNodeId))?.nameVn || orgNodeId}
              <button type="button" onClick={() => setOrgNodeId('')} className="hover:text-ink cursor-pointer font-bold ml-1">x</button>
            </span>
          )}

          {bookId && (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-sm bg-brand/5 text-brand border border-brand/30 text-[11px]">
              Sổ: {books.find((b) => Number(b.id) === Number(bookId))?.bookName || bookId}
              <button type="button" onClick={() => setBookId('')} className="hover:text-ink cursor-pointer font-bold ml-1">x</button>
            </span>
          )}

          {urgencyLevel && (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-sm bg-brand/5 text-brand border border-brand/30 text-[11px]">
              Độ khẩn: {urgencyLevel}
              <button type="button" onClick={() => setUrgencyLevel('')} className="hover:text-ink cursor-pointer font-bold ml-1">x</button>
            </span>
          )}

          {securityLevel && (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-sm bg-brand/5 text-brand border border-brand/30 text-[11px]">
              Độ mật: {securityLevel}
              <button type="button" onClick={() => setSecurityLevel('')} className="hover:text-ink cursor-pointer font-bold ml-1">x</button>
            </span>
          )}

          {(fromDate || toDate) && (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-sm bg-brand/5 text-brand border border-brand/30 text-[11px] tabular-nums">
              Thời gian: {fromDate || '...'} - {toDate || '...'}
              <button
                type="button"
                onClick={() => {
                  setFromDate('')
                  setToDate('')
                }}
                className="hover:text-ink cursor-pointer font-bold ml-1"
              >
                x
              </button>
            </span>
          )}

          <button
            type="button"
            onClick={onResetFilters}
            className="text-brand hover:underline font-medium text-[11px] ml-auto cursor-pointer"
          >
            Xóa tất cả bộ lọc ({activeFiltersCount})
          </button>
        </div>
      )}
    </section>
  )
}

