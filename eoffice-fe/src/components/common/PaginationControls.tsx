// Component điều khiển phân trang với số liệu canh thẳng cột tabular-nums
interface PaginationControlsProps {
  page: number
  totalPages: number
  totalElements: number
  pageSize: number
  onPageChange: (newPage: number) => void
  onPageSizeChange: (newPageSize: number) => void
  pageSizeOptions?: number[]
  itemName?: string
}

// Hiển thị thông tin phạm vi bản ghi, chọn kích thước trang và nút chuyển trang
export default function PaginationControls({
  page,
  totalPages,
  totalElements,
  pageSize,
  onPageChange,
  onPageSizeChange,
  pageSizeOptions = [8, 12, 16, 24],
  itemName = 'văn bản',
}: PaginationControlsProps) {
  if (totalElements <= 0) return null

  const fromIndex = (page - 1) * pageSize + 1
  const toIndex = Math.min(page * pageSize, totalElements)

  return (
    <div className="px-4 py-3 bg-surface border-t border-rule flex flex-wrap items-center justify-between gap-3 text-xs select-none">
      <div className="flex items-center gap-3 text-dim">
        <span>
          Hiển thị <strong className="text-ink font-mono tabular-nums">{fromIndex}</strong> –{' '}
          <strong className="text-ink font-mono tabular-nums">{toIndex}</strong> trong tổng số{' '}
          <strong className="text-ink font-mono tabular-nums">{totalElements}</strong> {itemName}
        </span>
        <div className="flex items-center gap-1.5 border-l border-rule pl-3">
          <span className="text-[11px] text-faint">Số bản ghi/trang:</span>
          <select
            value={pageSize}
            onChange={(e) => {
              onPageSizeChange(Number(e.target.value))
              onPageChange(1)
            }}
            className="bg-canvas border border-rule rounded-sm px-2 py-0.5 text-xs text-ink tabular-nums cursor-pointer"
          >
            {pageSizeOptions.map((opt) => (
              <option key={opt} value={opt}>
                {opt}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="flex items-center gap-1">
        <button
          type="button"
          disabled={page <= 1}
          onClick={() => onPageChange(1)}
          className="px-2 py-1 rounded-sm border border-rule bg-canvas text-dim hover:text-ink hover:border-muted-icon disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer text-xs transition-colors"
          title="Trang đầu"
          aria-label="Về trang đầu"
        >
          «
        </button>
        <button
          type="button"
          disabled={page <= 1}
          onClick={() => onPageChange(Math.max(1, page - 1))}
          className="px-2.5 py-1 rounded-sm border border-rule bg-canvas text-dim hover:text-ink hover:border-muted-icon disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer text-xs transition-colors"
          aria-label="Trang trước"
        >
          Trước
        </button>
        <span className="px-3 py-1 font-mono tabular-nums text-xs font-medium text-ink bg-canvas border border-rule rounded-sm">
          {page} / {Math.max(1, totalPages)}
        </span>
        <button
          type="button"
          disabled={page >= totalPages}
          onClick={() => onPageChange(Math.min(totalPages, page + 1))}
          className="px-2.5 py-1 rounded-sm border border-rule bg-canvas text-dim hover:text-ink hover:border-muted-icon disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer text-xs transition-colors"
          aria-label="Trang sau"
        >
          Sau
        </button>
        <button
          type="button"
          disabled={page >= totalPages}
          onClick={() => onPageChange(totalPages)}
          className="px-2 py-1 rounded-sm border border-rule bg-canvas text-dim hover:text-ink hover:border-muted-icon disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer text-xs transition-colors"
          title="Trang cuối"
          aria-label="Đến trang cuối"
        >
          »
        </button>
      </div>
    </div>
  )
}

