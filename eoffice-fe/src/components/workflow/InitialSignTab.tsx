// Tab hiển thị thông tin tệp ký và mô phỏng con dấu ký nháy thể thức
import type { WorkflowDoc } from './WorkflowActionModal'
import AlertBanner from '../common/AlertBanner'

export interface InitialSignTabProps {
  targetDoc?: WorkflowDoc
  modalDocDetails: Record<string, unknown> | null
  signerName: string
  signerRole: string
  onViewPdf?: (id: string | number) => void
  modalDataId: string | number
}

export default function InitialSignTab({
  targetDoc,
  modalDocDetails,
  signerName,
  signerRole,
  onViewPdf,
  modalDataId,
}: InitialSignTabProps) {
  const docAttachments = (modalDocDetails?.attachments || targetDoc?.attachments || []) as Array<{
    originalFileName?: string
    fileName?: string
    fileExtension?: string
    isMainDocument?: boolean
    fileSize?: number
  }>
  const rawFiles = ((targetDoc?.files || []) as string[])
  const pdfAttachment = docAttachments.find(
    (a) =>
      a.fileExtension?.toLowerCase() === 'pdf' ||
      a.originalFileName?.toLowerCase().endsWith('.pdf') ||
      a.fileName?.toLowerCase().endsWith('.pdf')
  )
  const rawPdf = rawFiles.find((f) => f.toLowerCase().endsWith('.pdf'))
  const hasPdf = Boolean(pdfAttachment || rawPdf)
  const pdfDisplayName = pdfAttachment?.originalFileName || pdfAttachment?.fileName || rawPdf || 'Chưa có tệp PDF'

  return (
    <div className="space-y-3">
      <div className="p-3 bg-surface border border-rule rounded-sm text-xs space-y-1.5">
        <div className="flex items-center justify-between">
          <span className="font-mono tabular-nums text-brand font-bold">
            {targetDoc?.docCode || targetDoc?.ref || `#${targetDoc?.id}`}
          </span>
          <span className="text-[11px] text-dim">{targetDoc?.unit}</span>
        </div>
        <div className="font-medium text-ink line-clamp-2">{targetDoc?.title}</div>
      </div>

      {hasPdf ? (
        <AlertBanner
          variant="ok"
          action={
            onViewPdf ? (
              <button
                type="button"
                onClick={() => onViewPdf(modalDataId)}
                className="text-[11px] font-semibold text-brand hover:underline shrink-0 cursor-pointer"
              >
                Xem PDF trước khi ký
              </button>
            ) : undefined
          }
        >
          Tệp ký chính: <strong>{pdfDisplayName}</strong>
        </AlertBanner>
      ) : (
        <AlertBanner variant="warn" title="Cảnh báo thể thức tệp: Chưa phát hiện tệp PDF">
          Quy trình Ký nháy thể thức đóng dấu điện tử qua PDFBox bắt buộc tệp chính phải là định dạng <strong>.pdf</strong>. Nếu văn bản chỉ có tệp Word (.docx), máy chủ có thể báo lỗi xử lý.
        </AlertBanner>
      )}

      {/* Mô phỏng con dấu Ký nháy thể thức chuẩn EPU */}
      <div className="border-2 border-[#104C97] bg-[#F0F5FF] rounded-sm p-3 space-y-2">
        <div className="flex items-center justify-between border-b border-[#104C97]/25 pb-1.5">
          <div className="flex items-center gap-1.5">
            <span className="font-bold text-[#104C97] text-xs">
              TRƯỜNG ĐẠI HỌC ĐIỆN LỰC - EPU
            </span>
          </div>
          <span className="text-[10px] font-bold text-[#104C97] bg-[#104C97]/10 px-1.5 py-0.5 rounded-sm border border-[#104C97]/20">
            KÝ NHÁY THỂ THỨC
          </span>
        </div>

        <div className="grid grid-cols-2 gap-2 text-[11px]">
          <div>
            <span className="text-dim text-[10px] block">Người ký:</span>
            <strong className="text-ink font-semibold">{signerName}</strong>
          </div>
          <div>
            <span className="text-dim text-[10px] block">Chức danh / Vai trò:</span>
            <strong className="text-ink font-semibold">{signerRole}</strong>
          </div>
        </div>

        <div className="flex items-center justify-between pt-1 border-t border-[#104C97]/20 text-[10px] text-[#104C97]">
          <span className="flex items-center gap-1 tabular-nums">
            <svg className="w-3.5 h-3.5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            Thời gian: {new Date().toLocaleString('vi-VN')}
          </span>
          <span className="font-mono text-[10px] bg-canvas px-1.5 py-0.5 rounded-sm border border-[#104C97]/30 tabular-nums">
            190 × 55 pt • SHA-256
          </span>
        </div>

        <div className="text-[10px] text-dim bg-canvas border border-[#104C97]/20 rounded-sm p-1.5 leading-tight">
          <strong>Quy chuẩn PDFBox:</strong> Con dấu điện tử màu xanh (#104C97) sẽ được đóng tự động vào góc dưới trang cuối cùng của tệp PDF. Sau khi ký nháy, hồ sơ sẽ chuyển sang <strong>Chờ Lãnh đạo duyệt (PENDING_APPROVAL)</strong>.
        </div>
      </div>
    </div>
  )
}

