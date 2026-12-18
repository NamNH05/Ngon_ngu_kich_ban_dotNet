// Modal xem trước tệp đính kèm (PDF, ảnh, văn bản) với viền phân tách rõ ràng
import type { AttachmentItem as Attachment } from '../../api/types'

export interface PreviewModalData {
  attachment: Attachment
  isOpen: boolean
  available: boolean
  type: 'pdf' | 'image' | 'text' | 'unsupported' | 'loading'
  url?: string | null
  notice?: string
  text?: string
  loading: boolean
}

export interface DocumentFilePreviewModalProps {
  previewModal: PreviewModalData | null
  onClose: () => void
  onDownload: (attachment: Attachment) => void
  onSetUnsupported?: (notice: string) => void
}

export default function DocumentFilePreviewModal({
  previewModal,
  onClose,
  onDownload,
  onSetUnsupported,
}: DocumentFilePreviewModalProps) {
  if (!previewModal?.isOpen) return null

  return (
    <div className="fixed inset-0 z-50 bg-ink/50 flex items-center justify-center p-4">
      <div className="bg-canvas border border-rule rounded-sm max-w-4xl w-full max-h-[92vh] flex flex-col p-5 space-y-4">
        {/* Header Modal */}
        <div className="flex items-center justify-between border-b border-rule pb-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-8 h-8 rounded-sm bg-brand/5 border border-brand/30 text-brand flex items-center justify-center text-xs font-bold shrink-0">
              PDF
            </span>
            <div className="min-w-0">
              <h3 className="font-semibold text-ink text-sm truncate" title={previewModal.attachment.originalFileName || previewModal.attachment.fileName}>
                {previewModal.attachment.originalFileName || previewModal.attachment.fileName || `Tệp đính kèm #${previewModal.attachment.id}`}
              </h3>
              <div className="flex items-center gap-2 text-[11px] text-faint mt-0.5 tabular-nums">
                {previewModal.attachment.fileSize && (
                  <span>{(previewModal.attachment.fileSize / 1024).toFixed(1)} KB</span>
                )}
                {previewModal.attachment.fileExtension && (
                  <span className="font-mono bg-surface px-1.5 py-0.5 rounded-sm border border-rule">
                    {previewModal.attachment.fileExtension.toUpperCase()}
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-2.5 py-1 rounded-sm border border-rule text-dim hover:text-ink hover:bg-surface text-xs font-medium cursor-pointer transition-colors"
            >
              Đóng
            </button>
          </div>
        </div>

        {/* Body: Bản xem trước hoặc Bắt lỗi định dạng */}
        <div className="flex-1 overflow-auto min-h-[220px]">
          {previewModal.loading ? (
            <div className="h-64 flex flex-col items-center justify-center bg-surface rounded-sm border border-rule text-dim text-xs gap-3">
              <div className="w-7 h-7 border-2 border-brand border-t-transparent rounded-full animate-spin" />
              <span>Đang nạp bản xem trước của tệp đính kèm...</span>
            </div>
          ) : !previewModal.available ? (
            /* Thông báo bản xem trước không khả dụng */
            <div className="py-10 px-6 bg-surface border border-rule rounded-sm text-center space-y-4">
              <div className="px-3 py-1.5 rounded-sm bg-warn/5 text-warn border border-warn/30 inline-flex items-center justify-center mx-auto text-xs font-semibold">
                Lưu ý
              </div>
              <div className="space-y-1.5 max-w-md mx-auto">
                <h4 className="text-ink font-semibold text-sm">
                  Bản xem trước không khả dụng với file hiện tại
                </h4>
                <p className="text-dim text-xs leading-relaxed">
                  {previewModal.notice || 'Định dạng tài liệu hoặc tệp dữ liệu này không hỗ trợ hiển thị trực tiếp trên trình duyệt web. Vui lòng tải xuống tệp để xem toàn bộ nội dung.'}
                </p>
              </div>

              <div className="pt-2 flex items-center justify-center gap-2">
                <button
                  type="button"
                  onClick={() => onDownload(previewModal.attachment)}
                  className="px-4 py-2 bg-brand hover:bg-brand-dim text-white text-xs font-semibold rounded-sm transition-colors cursor-pointer flex items-center gap-1.5"
                >
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                  </svg>
                  <span>Tải xuống để xem nội dung</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-2">
              {/* Toolbar xem trước */}
              <div className="flex items-center justify-between text-[11px] text-faint pb-1">
                <span className="font-mono">
                  Kiểu xem: <strong className="text-brand">{previewModal.type.toUpperCase()}</strong>
                </span>
                <div className="flex items-center gap-3">
                  {previewModal.url && (
                    <a
                      href={previewStateUrlOrDefault(previewModal.url)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-brand hover:underline cursor-pointer font-medium"
                    >
                      Mở tab mới
                    </a>
                  )}
                  <button
                    type="button"
                    onClick={() => onDownload(previewModal.attachment)}
                    className="text-dim hover:text-ink cursor-pointer flex items-center gap-1"
                  >
                    <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                    </svg>
                    <span>Tải xuống</span>
                  </button>
                </div>
              </div>

              {/* PDF Viewer */}
              {previewModal.type === 'pdf' && previewModal.url && (
                <div className="rounded-sm overflow-hidden border border-rule bg-surface">
                  <iframe
                    src={`${previewModal.url}#toolbar=0&navpanes=0`}
                    className="w-full h-[60vh]"
                    title="Bản xem trước tài liệu PDF"
                    onError={() => {
                      onSetUnsupported?.('Trình duyệt không thể nạp tệp PDF này trực tiếp. Vui lòng tải xuống.')
                    }}
                  />
                </div>
              )}

              {/* Image Viewer */}
              {previewModal.type === 'image' && previewModal.url && (
                <div className="rounded-sm overflow-hidden border border-rule bg-surface p-3 flex items-center justify-center max-h-[60vh]">
                  <img
                    src={previewModal.url}
                    alt={previewModal.attachment.originalFileName || 'Ảnh đính kèm'}
                    className="max-h-[56vh] max-w-full object-contain"
                    onError={() => {
                      onSetUnsupported?.('Tệp hình ảnh bị hỏng hoặc định dạng không được hỗ trợ.')
                    }}
                  />
                </div>
              )}

              {/* Text / Code Viewer */}
              {previewModal.type === 'text' && (
                <div className="rounded-sm border border-rule bg-surface overflow-hidden">
                  <div className="p-2 border-b border-rule text-[11px] text-faint font-mono bg-canvas">
                    Nội dung văn bản (Xem trước tối đa 8.000 ký tự):
                  </div>
                  <pre className="p-3 text-xs font-mono text-ink max-h-[55vh] overflow-auto whitespace-pre-wrap leading-relaxed select-text">
                    {previewModal.text || '(Tệp văn bản trống)'}
                  </pre>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer Modal */}
        <div className="flex items-center justify-end border-t border-rule pt-3 gap-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 bg-surface hover:bg-surface-dim border border-rule text-ink text-xs font-medium rounded-sm transition-colors cursor-pointer"
          >
            Đóng
          </button>
        </div>
      </div>
    </div>
  )
}

function previewStateUrlOrDefault(url: string): string {
  return url
}

