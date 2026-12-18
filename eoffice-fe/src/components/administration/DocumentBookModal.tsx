// Hộp thoại tạo mới hoặc cập nhật cấu hình sổ văn bản
import type { DictionaryItem } from '../../api/types'
import type { FlatOrgNodeOption } from '../../utils/orgNodes'
import type { DocumentBookItem } from '../../pages/administration/DocumentBooksPage'

export interface BookFormData {
  bookCode: string
  bookName: string
  year: number
  numberPattern: string
  bookLevel: number
  orgNodeId: number
  documentTypeId: number
}

export interface DocumentBookModalProps {
  isOpen: boolean
  editingBook: DocumentBookItem | null
  bookForm: BookFormData
  setBookForm: (form: BookFormData) => void
  documentTypes: DictionaryItem[]
  orgNodes: FlatOrgNodeOption[]
  onUpdateNumberPattern: (changes: Partial<BookFormData>) => void
  onSave: () => void
  onClose: () => void
}

// Form cấu hình sổ văn bản hỗ trợ tạo mới và sửa tên/mẫu số hiệu
export default function DocumentBookModal({
  isOpen,
  editingBook,
  bookForm,
  setBookForm,
  documentTypes,
  orgNodes,
  onUpdateNumberPattern,
  onSave,
  onClose,
}: DocumentBookModalProps) {
  if (!isOpen) return null

  return (
    <div className="fixed inset-0 z-50 bg-ink/40 flex items-center justify-center p-4">
      <div className="w-full max-w-lg bg-canvas border border-rule rounded-sm p-5 space-y-3">
        <div className="flex items-center justify-between border-b border-rule pb-2">
          <h2 className="text-ink font-semibold text-sm">
            {editingBook ? 'Cập nhật sổ văn bản' : 'Tạo sổ văn bản'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="text-dim hover:text-ink text-xs font-medium cursor-pointer"
          >
            Đóng
          </button>
        </div>

        {/* Chế độ cập nhật: chỉ sửa tên sổ và mẫu số hiệu */}
        {editingBook ? (
          <div className="space-y-3">
            <div className="bg-surface border border-rule rounded-sm p-3 text-xs space-y-2">
              <div className="flex items-center justify-between text-xs text-dim">
                <span className="font-semibold text-ink">Thông tin định danh sổ</span>
                <span>(Cố định theo quy định văn thư)</span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                <div>
                  <span className="text-dim text-xs block">Mã sổ:</span>
                  <span className="font-mono text-brand font-semibold">{editingBook.bookCode || '-'}</span>
                </div>
                <div>
                  <span className="text-dim text-xs block">Năm:</span>
                  <span className="font-mono tabular-nums text-ink">{editingBook.year || '-'}</span>
                </div>
                <div>
                  <span className="text-dim text-xs block">Cấp sổ:</span>
                  <span className="text-ink tabular-nums">Cấp {editingBook.bookLevel ?? editingBook.level ?? 1}</span>
                </div>
                <div>
                  <span className="text-dim text-xs block">Loại văn bản:</span>
                  <span className="text-ink truncate block">
                    {documentTypes.find((dt) => dt.id === editingBook.documentTypeId)?.nameVn || 'Văn bản'}
                  </span>
                </div>
                <div>
                  <span className="text-dim text-xs block">Đơn vị quản lý:</span>
                  <span className="text-ink truncate block">
                    {orgNodes.find((u) => u.id === editingBook.orgNodeId)?.nameVn || editingBook.orgNodeName || 'Trường'}
                  </span>
                </div>
                <div>
                  <span className="text-dim text-xs block">Số hiện tại:</span>
                  <span className="font-mono tabular-nums text-brand font-bold">{editingBook.currentNumber ?? 0}</span>
                </div>
              </div>
            </div>

            <div>
              <label className="block text-dim text-xs font-medium mb-1">
                Tên sổ văn bản <span className="text-bad">*</span>
              </label>
              <input
                value={bookForm.bookName}
                onChange={(event) => setBookForm({ ...bookForm, bookName: event.target.value })}
                placeholder="Tên sổ (Sổ Quyết định cấp Trường năm 2026)"
                className="w-full bg-surface border border-rule rounded-sm px-3 py-2 text-xs text-ink focus:border-brand"
              />
            </div>

            <div>
              <label className="block text-dim text-xs font-medium mb-1">
                Mẫu số hiệu văn bản <span className="text-bad">*</span>
              </label>
              <input
                value={bookForm.numberPattern}
                onChange={(event) => setBookForm({ ...bookForm, numberPattern: event.target.value })}
                placeholder="Mẫu số, ví dụ {NUM}/QD-DHDL"
                className="w-full bg-surface border border-rule rounded-sm px-3 py-2 text-xs text-ink font-mono focus:border-brand"
              />
              <span className="text-dim text-xs block mt-1">
                Cấu trúc: <code className="text-brand">{'{NUM}'}/MÃ-ĐƠNVỊ</code> (ví dụ: {'{NUM}'}/QĐ-ĐHEPU hoặc {'{NUM}'}/TB-CNTT)
              </span>
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-dim text-xs font-medium mb-1">
                  Mã sổ <span className="text-bad">*</span>
                </label>
                <input
                  value={bookForm.bookCode}
                  onChange={(event) => setBookForm({ ...bookForm, bookCode: event.target.value })}
                  placeholder="Mã sổ (SO-QD-2026)"
                  className="w-full bg-surface border border-rule rounded-sm px-3 py-2 text-xs text-ink uppercase font-mono focus:border-brand"
                />
              </div>
              <div>
                <label className="block text-dim text-xs font-medium mb-1">Năm</label>
                <input
                  type="number"
                  value={bookForm.year}
                  onChange={(event) => setBookForm({ ...bookForm, year: Number(event.target.value) })}
                  className="w-full bg-surface border border-rule rounded-sm px-3 py-2 text-xs text-ink font-mono tabular-nums focus:border-brand"
                />
              </div>
            </div>

            <div>
              <label className="block text-dim text-xs font-medium mb-1">
                Tên sổ văn bản <span className="text-bad">*</span>
              </label>
              <input
                value={bookForm.bookName}
                onChange={(event) => setBookForm({ ...bookForm, bookName: event.target.value })}
                placeholder="Tên sổ (Sổ Quyết định cấp Trường năm 2026)"
                className="w-full bg-surface border border-rule rounded-sm px-3 py-2 text-xs text-ink focus:border-brand"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-dim text-xs font-medium mb-1">Cấp sổ</label>
                <select
                  value={bookForm.bookLevel}
                  onChange={(event) => onUpdateNumberPattern({ bookLevel: Number(event.target.value) })}
                  className="w-full bg-surface border border-rule rounded-sm px-3 py-2 text-xs text-ink focus:border-brand cursor-pointer"
                >
                  <option value={1}>Cấp 1 (Cấp Trường)</option>
                  <option value={2}>Cấp 2 (Khoa / Phòng / Đơn vị con)</option>
                </select>
              </div>

              <div>
                <label className="block text-dim text-xs font-medium mb-1">
                  Loại văn bản <span className="text-bad">*</span>
                </label>
                <select
                  value={bookForm.documentTypeId}
                  onChange={(event) => onUpdateNumberPattern({ documentTypeId: Number(event.target.value) })}
                  className="w-full bg-surface border border-rule rounded-sm px-3 py-2 text-xs text-ink focus:border-brand cursor-pointer"
                >
                  <option value={0}>-- Chọn loại văn bản --</option>
                  {documentTypes.map((dt) => (
                    <option key={dt.id || dt.itemCd || dt.code} value={dt.id}>
                      {dt.nameVn || dt.name} ({dt.itemCd || dt.code})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-dim text-xs font-medium mb-1">
                Đơn vị quản lý sổ <span className="text-bad">*</span>
              </label>
              <select
                value={bookForm.orgNodeId}
                onChange={(event) => onUpdateNumberPattern({ orgNodeId: Number(event.target.value) })}
                className="w-full bg-surface border border-rule rounded-sm px-3 py-2 text-xs text-ink focus:border-brand cursor-pointer"
              >
                <option value={0}>-- Chọn đơn vị quản lý --</option>
                {orgNodes.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.displayName || `${u.prefix || ''}${u.nameVn || u.name} (${u.code})`}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-dim text-xs font-medium mb-1">
                Mẫu số hiệu <span className="text-bad">*</span>
              </label>
              <input
                value={bookForm.numberPattern}
                onChange={(event) => setBookForm({ ...bookForm, numberPattern: event.target.value })}
                placeholder="Mẫu số, ví dụ {NUM}/QD-DHDL"
                className="w-full bg-surface border border-rule rounded-sm px-3 py-2 text-xs text-ink font-mono focus:border-brand"
              />
              <span className="text-dim text-xs block mt-1">
                Cấu trúc: <code className="text-brand">{'{NUM}'}/MÃ-ĐƠNVỊ</code> (Số thứ tự sẽ tự động tăng từ 1 khi cấp số)
              </span>
            </div>
          </div>
        )}

        <div className="flex justify-end gap-2 pt-2 border-t border-rule">
          <button
            type="button"
            onClick={onClose}
            className="border border-rule bg-surface text-dim text-xs px-3 py-2 rounded-sm cursor-pointer hover:text-ink"
          >
            Hủy
          </button>
          <button
            type="button"
            onClick={onSave}
            className="bg-brand hover:bg-brand-dim text-white text-xs px-4 py-2 rounded-sm font-medium cursor-pointer transition-colors"
          >
            {editingBook ? 'Lưu thay đổi' : 'Tạo sổ'}
          </button>
        </div>
      </div>
    </div>
  )
}

