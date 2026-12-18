// Tab xem trước tệp đính kèm và tải lên tệp mới trong ngăn kéo hồ sơ
import type { ChangeEvent } from 'react'
import type { AttachmentItem as Attachment } from '../../api/types'
import AlertBanner from '../common/AlertBanner'

export interface DrawerPreviewTabProps {
  documentId: string | number
  documentTitle?: string
  documentStatus: string
  attachments: Attachment[]
  activeAttachment: Attachment | null
  previewState: {
    loading: boolean
    url: string | null
    type: 'pdf' | 'image' | 'text' | 'unsupported' | 'empty'
    notice?: string
    text?: string
  }
  fullscreenPreview: boolean
  setFullscreenPreview: (val: boolean) => void
  onSelectAttachment: (att: Attachment) => void
  onUploadAttachment: (e: ChangeEvent<HTMLInputElement>) => void
  onDownloadAttachment: (att: Attachment) => void
  onDeleteAttachment: (attId: string | number) => void
  onPreviewError?: () => void
}

export default function DrawerPreviewTab({
  documentId,
  documentTitle,
  documentStatus,
  attachments,
  activeAttachment,
  previewState,
  fullscreenPreview,
  setFullscreenPreview,
  onSelectAttachment,
  onUploadAttachment,
  onDownloadAttachment,
  onDeleteAttachment,
  onPreviewError,
}: DrawerPreviewTabProps) {
  const canUpload = ['DRAFT', 'REJECTED', 'NEEDS_REVISION'].includes(documentStatus)
  const hasPdf = attachments.some(
    (a) => a.fileExtension?.toLowerCase() === 'pdf' || a.originalFileName?.toLowerCase().endsWith('.pdf')
  )

  return (
    <div className="space-y-4">
      {/* Danh sách tệp đính kèm */}
      <div className="p-4 bg-surface border border-rule rounded-sm space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-ink text-xs font-semibold">
            Danh sách tệp đính kèm ({attachments.length}):
          </h3>
          {canUpload && (
            <label className="text-brand hover:underline text-xs font-medium cursor-pointer inline-flex items-center">
              <span>+ Tải tệp lên</span>
              <input type="file" onChange={onUploadAttachment} className="hidden" accept=".docx,.pdf" />
            </label>
          )}
        </div>

        {attachments.length > 0 ? (
          <div className="space-y-1.5">
            {attachments.map((file) => {
              const isSelectedAtt = activeAttachment?.id === file.id
              return (
                <div
                  key={file.id}
                  className={`p-2.5 rounded-sm border transition-colors flex items-center gap-2 text-xs cursor-pointer ${
                    isSelectedAtt
                      ? 'bg-brand/5 border-brand text-brand font-medium'
                      : 'bg-canvas hover:bg-surface-dim border-rule text-ink'
                  }`}
                  onClick={() => onSelectAttachment(file)}
                >
                  <div className="flex-1 min-w-0">
                    <div className="truncate font-medium" title={file.originalFileName}>
                      {file.originalFileName ?? `Tệp #${file.id}`}
                    </div>
                    <div className="flex items-center gap-2 text-[11px] text-faint mt-0.5 tabular-nums">
                      {file.fileSize && <span>{(file.fileSize / 1024).toFixed(1)} KB</span>}
                      {file.fileExtension && (
                        <span className="font-mono bg-surface px-1 py-0.5 rounded-sm border border-rule">
                          {file.fileExtension.toUpperCase()}
                        </span>
                      )}
                      {file.isMainDocument && (
                        <span className="px-1.5 py-0.5 rounded-sm bg-ok/5 text-ok font-semibold border border-ok/30">
                          Tệp chính
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-1 shrink-0" onClick={(e) => e.stopPropagation()}>
                    <button
                      type="button"
                      onClick={() => onSelectAttachment(file)}
                      className="px-2.5 py-1 rounded-sm bg-surface border border-rule text-brand hover:border-brand cursor-pointer text-[11px] font-medium"
                    >
                      Xem
                    </button>
                    <button
                      type="button"
                      onClick={() => void onDownloadAttachment(file)}
                      className="px-2.5 py-1 rounded-sm bg-surface border border-rule text-dim hover:text-ink cursor-pointer text-[11px] font-medium"
                    >
                      Tải xuống
                    </button>
                    {canUpload && (
                      <button
                        type="button"
                        onClick={() => void onDeleteAttachment(file.id)}
                        className="px-2 py-1 text-bad hover:underline cursor-pointer text-[11px] font-medium"
                        title="Xóa tệp đính kèm này"
                      >
                        Xóa
                      </button>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        ) : (
          <p className="text-faint text-xs">Hồ sơ hiện tại chưa có tệp đính kèm nào được tải lên.</p>
        )}

        {/* Cảnh báo định dạng PDF thể thức */}
        {attachments.length > 0 && !hasPdf && (
          <AlertBanner variant="warn" title="Lưu ý thể thức tệp ký">
            Văn bản chưa có tệp định dạng <strong>PDF (.pdf)</strong>. Để thực hiện ký nháy hoặc ký số phát hành, hệ thống yêu cầu hồ sơ phải có ít nhất một tệp định dạng PDF làm tệp ký.
          </AlertBanner>
        )}
      </div>

      {/* Khung bản xem trước của tệp (Preview Container) */}
      <div className="space-y-2">
        <div className="flex items-center justify-between text-[11px] text-faint">
          <span className="font-mono">
            Đang xem trước:{' '}
            <strong className="text-brand font-semibold">
              {previewState.type === 'unsupported' ? 'Không hỗ trợ' : previewState.type.toUpperCase()}
            </strong>
            {activeAttachment && (
              <span className="ml-1 text-ink font-normal truncate max-w-[200px] inline-block align-bottom">
                ({activeAttachment.originalFileName})
              </span>
            )}
          </span>
          <div className="flex items-center gap-2">
            {previewState.url && (
              <a
                href={previewState.url}
                target="_blank"
                rel="noopener noreferrer"
                className="text-brand hover:underline cursor-pointer font-medium"
              >
                Mở tab mới
              </a>
            )}
            {previewState.type === 'pdf' && (
              <button
                type="button"
                onClick={() => setFullscreenPreview(true)}
                className="text-dim hover:text-ink cursor-pointer font-medium ml-1"
              >
                Toàn màn hình
              </button>
            )}
          </div>
        </div>

        {previewState.loading ? (
          <div className="h-80 flex flex-col items-center justify-center bg-surface rounded-sm border border-rule text-dim text-xs gap-3">
            <div className="w-6 h-6 border-2 border-brand border-t-transparent rounded-full animate-spin" />
            <span>Đang nạp dữ liệu xem trước của tệp...</span>
          </div>
        ) : previewState.type === 'unsupported' ? (
          <div className="p-8 bg-surface border border-rule rounded-sm text-center space-y-3">
            <div className="px-3 py-1.5 rounded-sm bg-warn/5 text-warn border border-warn/30 inline-flex items-center justify-center mx-auto text-xs font-semibold">
              Lưu ý
            </div>
            <div className="space-y-1">
              <h4 className="text-ink font-semibold text-xs sm:text-sm">
                Bản xem trước không khả dụng với file hiện tại
              </h4>
              <p className="text-dim text-[11px] leading-relaxed max-w-sm mx-auto">
                {previewState.notice ||
                  'Định dạng tài liệu Office không hỗ trợ hiển thị trực tiếp trên trình duyệt web. Vui lòng tải xuống tệp để xem toàn bộ nội dung.'}
              </p>
            </div>
            {activeAttachment && (
              <div className="pt-2 flex items-center justify-center">
                <button
                  type="button"
                  onClick={() => void onDownloadAttachment(activeAttachment)}
                  className="px-4 py-2 bg-brand hover:bg-brand-dim text-white text-xs font-semibold rounded-sm transition-colors cursor-pointer"
                >
                  Tải xuống tệp để xem
                </button>
              </div>
            )}
          </div>
        ) : previewState.type === 'pdf' && previewState.url ? (
          <div className="rounded-sm overflow-hidden border border-rule bg-surface">
            <iframe
              src={`${previewState.url}#toolbar=0&navpanes=0`}
              className="w-full h-[460px]"
              title="Bản xem trước tài liệu PDF"
              onError={onPreviewError}
            />
          </div>
        ) : previewState.type === 'image' && previewState.url ? (
          <div className="rounded-sm overflow-hidden border border-rule bg-surface p-2 flex items-center justify-center max-h-96">
            <img
              src={previewState.url}
              alt="Bản xem trước"
              className="max-h-92 w-full object-contain"
            />
          </div>
        ) : previewState.type === 'text' ? (
          <div className="rounded-sm border border-rule bg-surface overflow-hidden">
            <div className="p-2 border-b border-rule text-[11px] text-faint font-mono bg-canvas">
              Nội dung văn bản (Xem trước tối đa 8.000 ký tự):
            </div>
            <pre className="p-3 text-xs font-mono text-ink max-h-80 overflow-auto whitespace-pre-wrap leading-relaxed select-text">
              {previewState.text || '(Tệp văn bản trống)'}
            </pre>
          </div>
        ) : (
          <div className="p-8 text-center text-xs text-faint bg-surface border border-rule rounded-sm">
            Chưa có tệp đính kèm nào được chọn để xem trước.
          </div>
        )}
      </div>

      {/* Modal phóng to toàn màn hình bản xem trước tệp */}
      {fullscreenPreview && previewState.url && (
        <div className="fixed inset-0 z-50 bg-ink/70 flex items-center justify-center p-4">
          <div className="bg-canvas border border-rule rounded-sm max-w-6xl w-full h-[92vh] flex flex-col p-5 space-y-3">
            <div className="flex items-center justify-between border-b border-rule pb-3">
              <div className="flex items-center gap-2">
                <div>
                  <h3 className="font-semibold text-ink text-sm">
                    {documentTitle || `Văn bản #${documentId}`}
                  </h3>
                  <div className="text-[11px] text-faint font-mono">
                    {activeAttachment?.originalFileName || 'Bản xem trước'}
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <a
                  href={previewState.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3 py-1.5 bg-surface border border-rule hover:border-brand text-brand rounded-sm text-xs font-medium transition-colors cursor-pointer"
                >
                  Mở tab mới
                </a>
                <button
                  type="button"
                  onClick={() => setFullscreenPreview(false)}
                  className="px-2.5 py-1.5 rounded-sm border border-rule text-dim hover:text-ink hover:bg-surface text-xs font-medium cursor-pointer transition-colors"
                >
                  Đóng
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-hidden rounded-sm border border-rule bg-surface">
              <iframe
                src={`${previewState.url}#toolbar=1&navpanes=1`}
                className="w-full h-full"
                title="Bản xem trước toàn màn hình"
              />
            </div>

            <div className="flex items-center justify-end border-t border-rule pt-2">
              <button
                type="button"
                onClick={() => setFullscreenPreview(false)}
                className="px-4 py-2 bg-surface hover:bg-surface-dim border border-rule text-ink text-xs font-medium rounded-sm transition-colors cursor-pointer"
              >
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

