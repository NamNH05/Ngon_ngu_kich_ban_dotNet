// Ngăn hiển thị thông tin tóm tắt chi tiết của sổ văn bản được chọn
import type { DocumentBookItem } from '../../pages/administration/DocumentBooksPage'

export interface DocumentBookDetailDrawerProps {
  selected: DocumentBookItem | null
  onClose: () => void
}

// Hiển thị mã sổ, năm, mẫu số và trạng thái đóng/mở
export default function DocumentBookDetailDrawer({
  selected,
  onClose,
}: DocumentBookDetailDrawerProps) {
  if (!selected) return null

  return (
    <section className="bg-canvas border border-rule rounded-sm p-4 space-y-2">
      <div className="flex justify-between">
        <h2 className="text-ink text-sm font-semibold">Chi tiết sổ văn bản</h2>
        <button type="button" onClick={onClose} className="text-dim hover:text-ink text-xs cursor-pointer">
          Đóng
        </button>
      </div>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-2 text-xs">
        <div>
          <span className="text-dim">Mã sổ</span>
          <p className="text-ink font-mono">{selected.bookCode ?? '-'}</p>
        </div>
        <div>
          <span className="text-dim">Năm</span>
          <p className="text-ink font-mono tabular-nums">{selected.year ?? '-'}</p>
        </div>
        <div>
          <span className="text-dim">Mẫu số</span>
          <p className="text-ink font-mono">{selected.numberPattern ?? '-'}</p>
        </div>
        <div>
          <span className="text-dim">Trạng thái</span>
          <p className="text-ink">{selected.isClosed ? 'Đã đóng' : 'Đang dùng'}</p>
        </div>
      </div>
    </section>
  )
}

