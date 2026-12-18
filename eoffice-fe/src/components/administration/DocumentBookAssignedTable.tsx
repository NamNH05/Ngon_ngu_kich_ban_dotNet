// Bảng danh sách văn bản đã được cấp số vào sổ chính thức
import { useState } from 'react'
import type { DocumentBookItem, AssignedDocItem } from '../../pages/administration/DocumentBooksPage'
import StatusBadge from '../common/StatusBadge'

export interface DocumentBookAssignedTableProps {
  books: DocumentBookItem[]
  assignedDocs: AssignedDocItem[]
  assignedSearch: string
  setAssignedSearch: (val: string) => void
  filterBookId: string
  setFilterBookId: (val: string) => void
  assignedPage: number
  setAssignedPage: (val: number | ((p: number) => number)) => void
  assignedPageSize: number
  setAssignedPageSize: (val: number) => void
  onCopyNumber: (num: string) => void
}

// Hiển thị bảng tra cứu văn bản đã cấp số và hộp thoại xem chi tiết
export default function DocumentBookAssignedTable({
  books,
  assignedDocs,
  assignedSearch,
  setAssignedSearch,
  filterBookId,
  setFilterBookId,
  assignedPage,
  setAssignedPage,
  assignedPageSize,
  setAssignedPageSize,
  onCopyNumber,
}: DocumentBookAssignedTableProps) {
  const [detailDoc, setDetailDoc] = useState<AssignedDocItem | null>(null)

  const filteredAssignedDocs = assignedDocs.filter((d) => {
    const matchBook = filterBookId === 'ALL' || String(d.bookId) === filterBookId
    const q = assignedSearch.toLowerCase().trim()
    const matchQuery =
      !q ||
      d.documentNumber?.toLowerCase().includes(q) ||
      d.title?.toLowerCase().includes(q) ||
      d.signer?.toLowerCase().includes(q) ||
      String(d.id ?? '').toLowerCase().includes(q)
    return matchBook && matchQuery
  })

  const assignedTotalPages = Math.ceil(filteredAssignedDocs.length / assignedPageSize) || 1
  const paginatedAssignedDocs = filteredAssignedDocs.slice(
    (assignedPage - 1) * assignedPageSize,
    assignedPage * assignedPageSize
  )

  return (
    <section className="bg-canvas border border-rule rounded-sm overflow-hidden space-y-3">
      <div className="p-4 border-b border-rule flex items-center justify-between flex-wrap gap-3">
        <div>
          <h2 className="text-ink font-semibold text-sm">Bảng danh sách văn bản đã được cấp số</h2>
          <p className="text-dim text-xs">
            Theo dõi các văn bản đã cấp số vào sổ chính thức, sẵn sàng hoặc đã ban hành
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <input
            type="text"
            placeholder="Tìm số hiệu, trích yếu, người ký..."
            value={assignedSearch}
            onChange={(e) => {
              setAssignedSearch(e.target.value)
              setAssignedPage(1)
            }}
            className="bg-surface border border-rule rounded-sm px-3 py-1.5 text-xs text-ink focus:border-brand w-56"
          />

          <select
            value={filterBookId}
            onChange={(e) => {
              setFilterBookId(e.target.value)
              setAssignedPage(1)
            }}
            className="bg-surface border border-rule rounded-sm px-3 py-1.5 text-xs text-ink focus:border-brand cursor-pointer"
          >
            <option value="ALL">Tất cả các sổ ({assignedDocs.length})</option>
            {books.map((b) => (
              <option key={b.id} value={String(b.id)}>
                {b.bookName ?? b.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[950px] text-left text-xs">
          <thead className="bg-surface border-b border-rule text-dim font-medium">
            <tr>
              <th className="px-4 py-3">Số hiệu chính thức</th>
              <th className="px-4 py-3">Trích yếu nội dung</th>
              <th className="px-4 py-3">Sổ văn bản</th>
              <th className="px-3 py-3">Ngày cấp / Ngày ban hành</th>
              <th className="px-3 py-3">Người ký / Đơn vị</th>
              <th className="px-3 py-3">Trạng thái</th>
              <th className="px-4 py-3 text-right">Thao tác</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-rule/60">
            {filteredAssignedDocs.length === 0 ? (
              <tr>
                <td colSpan={7} className="p-8 text-center text-faint text-xs">
                  Không tìm thấy văn bản nào trong sổ.
                </td>
              </tr>
            ) : (
              paginatedAssignedDocs.map((doc) => {
                return (
                  <tr key={doc.id || doc.documentNumber} className="hover:bg-surface/60 transition-colors">
                    <td className="px-4 py-3">
                      <span className="font-mono font-bold text-xs text-brand bg-brand/5 px-2 py-0.5 rounded-sm border border-brand/30">
                        {doc.documentNumber}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-ink font-medium max-w-md">
                      <div className="line-clamp-2">{doc.title}</div>
                    </td>
                    <td className="px-4 py-3 text-dim">
                      <span className="text-xs font-medium">{doc.bookName || doc.bookCode || 'Sổ cấp Trường'}</span>
                    </td>
                    <td className="px-3 py-3 font-mono tabular-nums text-dim text-xs">{doc.effectiveDate || '-'}</td>
                    <td className="px-3 py-3 text-dim">
                      <div className="text-ink font-medium">{doc.signer || 'Hiệu trưởng'}</div>
                      <div className="text-xs text-dim">{doc.department || 'ĐH Điện Lực'}</div>
                    </td>
                    <td className="px-3 py-3">
                      <StatusBadge variant="ok" showDot={false}>
                        {doc.status || 'Đã vào sổ'}
                      </StatusBadge>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => onCopyNumber(doc.documentNumber)}
                          className="text-brand hover:underline font-medium text-xs cursor-pointer"
                        >
                          Sao chép số
                        </button>
                        <span className="text-rule">|</span>
                        <button
                          type="button"
                          onClick={() => setDetailDoc(doc)}
                          className="text-dim hover:text-ink text-xs cursor-pointer"
                        >
                          Xem chi tiết
                        </button>
                      </div>
                    </td>
                  </tr>
                )
              })
            )}
          </tbody>
        </table>
      </div>

      {filteredAssignedDocs.length > 0 && (
        <div className="px-4 py-3 bg-surface border-t border-rule flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-3 text-dim">
            <span className="tabular-nums">
              Hiển thị <strong className="text-ink font-mono">{(assignedPage - 1) * assignedPageSize + 1}</strong> –{' '}
              <strong className="text-ink font-mono">{Math.min(assignedPage * assignedPageSize, filteredAssignedDocs.length)}</strong>{' '}
              trong tổng số <strong className="text-ink font-mono">{filteredAssignedDocs.length}</strong> văn bản
            </span>
            <div className="flex items-center gap-1.5 border-l border-rule pl-3">
              <span className="text-xs text-dim">Số bản ghi/trang:</span>
              <select
                value={assignedPageSize}
                onChange={(e) => {
                  setAssignedPageSize(Number(e.target.value))
                  setAssignedPage(1)
                }}
                className="bg-canvas border border-rule rounded-sm px-2 py-0.5 text-xs text-ink cursor-pointer"
              >
                <option value={8}>8</option>
                <option value={12}>12</option>
                <option value={16}>16</option>
                <option value={24}>24</option>
              </select>
            </div>
          </div>

          <div className="flex items-center gap-1">
            <button
              type="button"
              disabled={assignedPage <= 1}
              onClick={() => setAssignedPage(1)}
              className="px-2 py-1 rounded-sm border border-rule bg-canvas text-dim hover:text-ink disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer text-xs"
              title="Trang đầu"
            >
              «
            </button>
            <button
              type="button"
              disabled={assignedPage <= 1}
              onClick={() => setAssignedPage((p) => Math.max(1, p - 1))}
              className="px-2.5 py-1 rounded-sm border border-rule bg-canvas text-dim hover:text-ink disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer text-xs"
            >
              Trước
            </button>
            <span className="px-3 py-1 font-mono tabular-nums text-xs font-medium text-ink bg-canvas border border-rule rounded-sm">
              {assignedPage} / {assignedTotalPages}
            </span>
            <button
              type="button"
              disabled={assignedPage >= assignedTotalPages}
              onClick={() => setAssignedPage((p) => Math.min(assignedTotalPages, p + 1))}
              className="px-2.5 py-1 rounded-sm border border-rule bg-canvas text-dim hover:text-ink disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer text-xs"
            >
              Sau
            </button>
            <button
              type="button"
              disabled={assignedPage >= assignedTotalPages}
              onClick={() => setAssignedPage(assignedTotalPages)}
              className="px-2 py-1 rounded-sm border border-rule bg-canvas text-dim hover:text-ink disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer text-xs"
              title="Trang cuối"
            >
              »
            </button>
          </div>
        </div>
      )}

      {/* Hộp thoại chi tiết văn bản đã cấp số */}
      {detailDoc && (
        <div className="fixed inset-0 z-50 bg-ink/40 flex items-center justify-center p-4">
          <div className="w-full max-w-lg bg-canvas border border-rule rounded-sm p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-rule pb-3">
              <h3 className="text-ink font-bold text-sm">Chi tiết văn bản đã cấp số</h3>
              <button type="button" onClick={() => setDetailDoc(null)} className="text-dim hover:text-ink cursor-pointer">
                ✕
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div className="bg-brand/5 border border-brand/30 p-3 rounded-sm flex items-center justify-between">
                <div>
                  <span className="text-dim text-xs font-semibold">Số hiệu chính thức</span>
                  <div className="font-mono text-brand font-bold text-base">{detailDoc.documentNumber}</div>
                </div>
                <button
                  type="button"
                  onClick={() => onCopyNumber(detailDoc.documentNumber)}
                  className="bg-brand text-white text-xs px-2.5 py-1 rounded-sm cursor-pointer"
                >
                  Sao chép
                </button>
              </div>

              <div>
                <span className="text-dim text-xs block font-medium">Trích yếu nội dung:</span>
                <p className="text-ink font-medium mt-0.5">{detailDoc.title}</p>
              </div>

              <div className="grid grid-cols-2 gap-3 bg-surface p-3 rounded-sm border border-rule">
                <div>
                  <span className="text-dim text-xs block">Sổ văn bản:</span>
                  <span className="text-ink font-medium">{detailDoc.bookName}</span>
                </div>
                <div>
                  <span className="text-dim text-xs block">Ngày cấp / ban hành:</span>
                  <span className="text-ink font-mono tabular-nums">{detailDoc.effectiveDate || '-'}</span>
                </div>
                <div>
                  <span className="text-dim text-xs block">Người ký:</span>
                  <span className="text-ink">{detailDoc.signer || 'Hiệu trưởng'}</span>
                </div>
                <div>
                  <span className="text-dim text-xs block">Cơ quan / Đơn vị:</span>
                  <span className="text-ink">{detailDoc.department || 'Trường Đại học Điện lực'}</span>
                </div>
              </div>
            </div>

            <div className="flex justify-end pt-2 border-t border-rule">
              <button
                type="button"
                onClick={() => setDetailDoc(null)}
                className="bg-surface border border-rule text-ink text-xs px-4 py-2 rounded-sm cursor-pointer"
              >
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  )
}

