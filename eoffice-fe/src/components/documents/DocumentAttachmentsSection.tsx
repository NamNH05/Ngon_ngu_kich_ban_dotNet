// Component danh sách tệp đính kèm và cảnh báo thể thức PDF
import type { ChangeEvent } from 'react'
import type { AttachmentItem as Attachment } from '../../api/types'
import AlertBanner from '../common/AlertBanner'

export interface DocumentAttachmentsSectionProps {
  attachments: Attachment[]
  documentStatus: string
  onUpload: (e: ChangeEvent<HTMLInputElement>) => void
  onPreview: (file: Attachment) => void
  onDownload: (file: Attachment) => void
  onDelete: (attachmentId: string | number) => void
}

export default function DocumentAttachmentsSection({
  attachments,
  documentStatus,
  onUpload,
  onPreview,
  onDownload,
  onDelete,
}: DocumentAttachmentsSectionProps) {
  const canUpload = ['DRAFT', 'REJECTED', 'NEEDS_REVISION'].includes(documentStatus)
  const hasPdf = attachments.some(
    (a) => a.fileExtension?.toLowerCase() === 'pdf' || a.originalFileName?.toLowerCase().endsWith('.pdf')
  )

  return (
    <div>
      <div className="flex items-center justify-between mb-2">
        <h2 className="text-ink text-sm font-semibold">Tệp đính kèm</h2>
        {canUpload && (
          <label className="text-brand text-xs cursor-pointer hover:underline">
            + Tải tệp lên (.docx, .pdf)
            <input type="file" onChange={onUpload} className="hidden" accept=".docx,.pdf" />
          </label>
        )}
      </div>

      {attachments.length ? (
        attachments.map((file) => (
          <div key={file.id} className="border-t border-rule py-2 flex items-center gap-2 text-xs">
            <div className="text-ink flex-1 truncate flex items-center gap-2">
              <span className="font-mono text-[10px] px-1.5 py-0.5 rounded-sm bg-surface border border-rule text-dim font-medium select-none">
                {(file.fileExtension || file.originalFileName?.split('.').pop() || 'FILE').toUpperCase()}
              </span>
              <span className="truncate font-medium">{file.originalFileName ?? 'Tệp đính kèm'}</span>
              {file.isMainDocument && (
                <span className="shrink-0 px-1.5 py-0.5 rounded-sm text-[10px] bg-brand/5 text-brand border border-brand/30 font-medium">
                  Tệp chính
                </span>
              )}
            </div>
            <button
              type="button"
              onClick={() => onPreview(file)}
              className="text-brand hover:underline cursor-pointer font-medium px-2 py-0.5 rounded-sm hover:bg-brand/5 transition-colors"
            >
              Xem trước
            </button>
            <button
              type="button"
              onClick={() => onDownload(file)}
              className="text-dim hover:text-ink hover:underline cursor-pointer"
            >
              Tải xuống
            </button>
            {canUpload && (
              <button
                type="button"
                onClick={() => onDelete(file.id)}
                className="text-bad hover:underline cursor-pointer ml-1"
              >
                Xóa
              </button>
            )}
          </div>
        ))
      ) : (
        <p className="text-faint text-xs">Chưa có tệp đính kèm.</p>
      )}

      {attachments.length > 0 && !hasPdf && (
        <div className="mt-3">
          <AlertBanner variant="warn" title="Lưu ý thể thức tệp ký">
            Văn bản hiện chưa có tệp định dạng <strong>PDF (.pdf)</strong>. Để thực hiện Ký nháy hoặc Ký số phát hành, hệ thống yêu cầu hồ sơ phải có ít nhất một tệp định dạng PDF làm tệp ký.
          </AlertBanner>
        </div>
      )}
    </div>
  )
}

