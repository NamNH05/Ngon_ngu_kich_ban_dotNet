// Tab cấp số vào sổ văn bản và ký số PKI phát hành chính thức
import type { WorkflowDoc } from './WorkflowActionModal'
import AlertBanner from '../common/AlertBanner'

export interface PublishSignTabProps {
  act: string
  targetDoc?: WorkflowDoc
  availableBooks: Array<{ id: number | string; bookName?: string; name?: string; numberPattern?: string }>
  selectedBookId: string
  setSelectedBookId: (id: string) => void
  officialNumber: string
  setOfficialNumber: (num: string) => void
  issueDate: string
  setIssueDate: (d: string) => void
  effectiveDate: string
  setEffectiveDate: (d: string) => void
  isPublicToAll?: boolean
  setIsPublicToAll?: (v: boolean) => void
}

export default function PublishSignTab({
  act,
  targetDoc,
  availableBooks,
  selectedBookId,
  setSelectedBookId,
  officialNumber,
  setOfficialNumber,
  issueDate,
  setIssueDate,
  effectiveDate,
  setEffectiveDate,
  isPublicToAll = true,
  setIsPublicToAll,
}: PublishSignTabProps) {
  if (act === 'assign_number') {
    return (
      <div className="space-y-3 p-3 bg-surface border border-rule rounded-sm">
        <AlertBanner variant="info" title="Đăng ký vào Sổ văn bản">
          Cán bộ Văn thư chọn sổ văn bản để hệ thống tự động khóa ghi độc quyền (Pessimistic Lock) và sinh số hiệu chính thức tiếp theo cho văn bản.
        </AlertBanner>
        <div>
          <label className="block text-dim text-[11px] font-medium mb-1">
            Sổ văn bản cấp số <span className="text-bad">*</span>
          </label>
          <select
            value={selectedBookId}
            onChange={(e) => setSelectedBookId(e.target.value)}
            className="w-full bg-canvas border border-rule rounded-sm px-3 py-1.5 text-xs text-ink focus:border-brand"
          >
            <option value="">-- Chọn sổ văn bản (Khóa ghi độc quyền) --</option>
            {availableBooks.map((b) => (
              <option key={b.id} value={b.id}>
                {b.bookName || b.name || `Sổ #${b.id}`}{' '}
                {(b as Record<string, unknown>).documentTypeName ? `[Loại: ${(b as Record<string, unknown>).documentTypeName}]` : ''}{' '}
                {b.numberPattern ? `(${b.numberPattern})` : ''}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-dim text-[11px] font-medium mb-1">Ngày hiệu lực</label>
          <input
            type="date"
            value={effectiveDate}
            onChange={(e) => setEffectiveDate(e.target.value)}
            className="w-full bg-canvas border border-rule rounded-sm px-3 py-1.5 text-xs text-ink focus:border-brand tabular-nums"
          />
        </div>
      </div>
    )
  }

  // Luồng ký số & phát hành
  const docFiles = (targetDoc?.files || []) as string[]
  const hasPdf = docFiles.some((f) => f.toLowerCase().endsWith('.pdf'))
  const existingNum =
    (targetDoc?.officialNumber as string) ||
    ((targetDoc as Record<string, unknown>)?.documentNumber as string) ||
    officialNumber ||
    ''

  return (
    <div className="space-y-3">
      {docFiles.length > 0 && !hasPdf && (
        <AlertBanner variant="warn" title="Cảnh báo định dạng">
          Văn bản chưa có tệp định dạng <strong>.pdf</strong>. Quá trình ký số PKI bắt buộc tệp chính phải là PDF, nếu chỉ có Word (.docx) máy chủ sẽ báo lỗi lưu trữ (STORAGE_ERROR).
        </AlertBanner>
      )}

      <AlertBanner variant="info" title="Ký số điện tử PKI & Ban hành chính thức">
        Ký số PKI X.509 PAdES bằng chứng thư số của Hiệu trưởng, nhúng con dấu đỏ của trường, tạo file PDF chính thức có dấu niêm phong DocMDP và chuyển trạng thái sang <strong>PUBLISHED</strong>.
      </AlertBanner>

      {setIsPublicToAll && (
        <div className="p-3 bg-surface border border-rule rounded-sm">
          <label className="flex items-center gap-2 text-xs text-ink cursor-pointer font-medium">
            <input
              type="checkbox"
              checked={isPublicToAll}
              onChange={(e) => setIsPublicToAll(e.target.checked)}
              className="rounded-sm border-rule text-brand"
            />
            Phát hành công khai toàn trường (isPublicToAll = true)
          </label>
          <p className="text-[11px] text-faint mt-1 pl-5">
            Cho phép toàn thể cán bộ, giảng viên có thể xem và tra cứu văn bản này ngay sau khi ban hành.
          </p>
        </div>
      )}

      <div className="space-y-3 p-3 bg-surface border border-rule rounded-sm">
        <div className="font-semibold text-xs text-ink">Thông tin cấp số và ban hành</div>
        {existingNum ? (
          <AlertBanner variant="info" title={`Văn bản đã được cấp số hiệu: ${existingNum}`}>
            Hệ thống sẽ tái sử dụng số hiệu này để niêm phong ký số PKI và phát hành (không cấp số lại từ sổ).
          </AlertBanner>
        ) : (
          <div className="space-y-2.5 pt-1">
            <div>
              <label className="block text-dim text-[11px] font-medium mb-1">
                Sổ văn bản cấp số <span className="text-bad">*</span>
              </label>
              <select
                value={selectedBookId}
                onChange={(e) => setSelectedBookId(e.target.value)}
                className="w-full bg-canvas border border-rule rounded-sm px-3 py-1.5 text-xs text-ink focus:border-brand"
              >
                <option value="">-- Chọn sổ văn bản (Khóa ghi độc quyền) --</option>
                {availableBooks.map((b) => {
                  const isMatched =
                    (targetDoc?.documentTypeId &&
                      (b as Record<string, unknown>).documentTypeId &&
                      Number((b as Record<string, unknown>).documentTypeId) === Number(targetDoc.documentTypeId)) ||
                    (targetDoc?.documentTypeName &&
                      (b as Record<string, unknown>).documentTypeName &&
                      String((b as Record<string, unknown>).documentTypeName).trim().toLowerCase() ===
                        String(targetDoc.documentTypeName).trim().toLowerCase())
                  return (
                    <option key={b.id} value={b.id}>
                      {b.bookName || b.name || `Sổ #${b.id}`}{' '}
                      {(b as Record<string, unknown>).documentTypeName
                        ? `[Loại: ${(b as Record<string, unknown>).documentTypeName}]`
                        : ''}{' '}
                      {b.numberPattern ? `(${b.numberPattern})` : ''} {isMatched ? '(Khớp loại)' : ''}
                    </option>
                  )
                })}
              </select>
              {(() => {
                const sel = availableBooks.find((b) => String(b.id) === String(selectedBookId)) as Record<string, unknown> | undefined
                const docTypeName = targetDoc?.documentTypeName || targetDoc?.type || targetDoc?.documentTypeCd
                if (!sel || !docTypeName || !sel.documentTypeName) return null
                const isMismatch = String(sel.documentTypeName).trim().toLowerCase() !== String(docTypeName).trim().toLowerCase()
                if (!isMismatch) return null
                return (
                  <p className="text-warn text-[11px] mt-1 leading-relaxed font-medium">
                    Cảnh báo: Sổ "{String(sel.bookName)}" dành cho loại "{String(sel.documentTypeName)}", có thể không khớp với loại của văn bản này ("{String(docTypeName)}").
                  </p>
                )
              })()}
            </div>
            <div>
              <label className="block text-dim text-[11px] font-medium mb-1">
                Số hiệu chính thức (officialNumber - để trống nếu tự động theo sổ)
              </label>
              <input
                type="text"
                value={officialNumber}
                onChange={(e) => setOfficialNumber(e.target.value)}
                placeholder="Ví dụ: 15/QĐ-ĐHEPU"
                className="w-full bg-canvas border border-rule rounded-sm px-3 py-1.5 text-xs text-ink focus:border-brand tabular-nums"
              />
            </div>
          </div>
        )}
        <div className="grid grid-cols-2 gap-2 pt-1">
          <div>
            <label className="block text-dim text-[11px] font-medium mb-1">Ngày ban hành</label>
            <input
              type="date"
              value={issueDate}
              onChange={(e) => setIssueDate(e.target.value)}
              className="w-full bg-canvas border border-rule rounded-sm px-3 py-1.5 text-xs text-ink focus:border-brand tabular-nums"
            />
          </div>
          <div>
            <label className="block text-dim text-[11px] font-medium mb-1">Ngày hiệu lực</label>
            <input
              type="date"
              value={effectiveDate}
              onChange={(e) => setEffectiveDate(e.target.value)}
              className="w-full bg-canvas border border-rule rounded-sm px-3 py-1.5 text-xs text-ink focus:border-brand tabular-nums"
            />
          </div>
        </div>
      </div>
    </div>
  )
}

