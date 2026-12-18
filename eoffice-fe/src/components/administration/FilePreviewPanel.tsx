// Component hiển thị bản xem trước cho PDF, hình ảnh, văn bản và media
import { useState } from 'react'
import type { StoredFileItem } from '../../api/types'

interface FilePreviewPanelProps {
  selected: StoredFileItem
  previewLoading: boolean
  previewAvailable: boolean
  previewNotice: string
  previewType: 'pdf' | 'image' | 'text' | 'audio' | 'video' | 'unsupported'
  previewUrl: string | null
  previewText: string
  getDisplayName: (file?: StoredFileItem | null) => string
  onDownload: (file: StoredFileItem) => void
  onPreviewError?: (notice: string) => void
}

// Hiển thị nội dung xem trước hoặc thông báo tải xuống khi định dạng không hỗ trợ
export default function FilePreviewPanel({
  selected,
  previewLoading,
  previewAvailable,
  previewNotice,
  previewType,
  previewUrl,
  previewText,
  getDisplayName,
  onDownload,
  onPreviewError,
}: FilePreviewPanelProps) {
  const [fullscreenPreview, setFullscreenPreview] = useState(false)

  if (previewLoading) {
    return (
      <div className="h-64 flex flex-col items-center justify-center bg-surface rounded-sm border border-rule text-dim text-xs gap-2">
        <div className="w-6 h-6 border-2 border-brand border-t-transparent rounded-full animate-spin" />
        <span>Đang nạp bản xem trước của tệp...</span>
      </div>
    )
  }

  if (!previewAvailable) {
    return (
      <div className="p-6 bg-surface border border-rule rounded-sm text-center space-y-3">
        <div className="w-12 h-12 rounded-sm bg-warn/5 text-warn border border-warn/30 flex items-center justify-center mx-auto text-xs font-bold">
          LƯU Ý
        </div>
        <div className="space-y-1">
          <h4 className="text-ink font-semibold text-sm">
            Bản xem trước không khả dụng với file hiện tại
          </h4>
          <p className="text-dim text-xs leading-relaxed max-w-xs mx-auto">
            {previewNotice || 'Định dạng tài liệu hoặc tệp dữ liệu này không hỗ trợ hiển thị trực tiếp trên trình duyệt web.'}
          </p>
        </div>

        <div className="pt-2 flex items-center justify-center gap-2">
          <button
            type="button"
            onClick={() => void onDownload(selected)}
            className="px-4 py-2 bg-brand hover:bg-brand-dim text-white text-xs font-semibold rounded-sm transition-colors cursor-pointer flex items-center gap-1.5"
          >
            <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
            </svg>
            <span>Tải xuống để xem nội dung</span>
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-2">
      {/* Thanh công cụ xem trước */}
      <div className="flex items-center justify-between text-xs text-dim pb-1">
        <span className="font-mono">
          Kiểu xem: <strong className="text-brand uppercase">{previewType}</strong>
        </span>
        <div className="flex items-center gap-2">
          {previewUrl && (
            <a
              href={previewUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="text-brand hover:underline cursor-pointer flex items-center gap-1"
            >
              <span>Mở tab mới</span>
            </a>
          )}
          {(previewType === 'pdf' || previewType === 'image' || previewType === 'text') && (
            <button
              type="button"
              onClick={() => setFullscreenPreview(true)}
              className="text-dim hover:text-ink cursor-pointer flex items-center gap-1 ml-1"
              title="Phóng to toàn màn hình"
              aria-label="Phóng to toàn màn hình"
            >
              <span>Phóng to</span>
            </button>
          )}
        </div>
      </div>

      {/* Xem trước PDF */}
      {previewType === 'pdf' && previewUrl && (
        <div className="rounded-sm overflow-hidden border border-rule bg-surface">
          <iframe
            src={`${previewUrl}#toolbar=0&navpanes=0`}
            className="w-full h-80"
            title="Bản xem trước PDF"
            onError={() => {
              onPreviewError?.('Trình duyệt không thể giải mã nội dung tài liệu PDF này.')
            }}
          />
        </div>
      )}

      {/* Xem trước hình ảnh */}
      {previewType === 'image' && previewUrl && (
        <div
          className="rounded-sm overflow-hidden border border-rule bg-surface p-2 flex items-center justify-center cursor-pointer group relative"
          onClick={() => setFullscreenPreview(true)}
          title="Bấm để phóng to ảnh"
        >
          <img
            src={previewUrl}
            alt={getDisplayName(selected)}
            className="max-h-72 w-full object-contain rounded-sm transition-transform group-hover:scale-[1.02]"
            onError={() => {
              onPreviewError?.('Tệp hình ảnh bị hỏng hoặc định dạng không được trình duyệt hỗ trợ.')
            }}
          />
          <span className="absolute bottom-3 right-3 bg-ink/80 text-white text-xs px-2 py-0.5 rounded-sm opacity-0 group-hover:opacity-100 transition-opacity">
            Bấm để phóng to
          </span>
        </div>
      )}

      {/* Xem trước văn bản / mã nguồn */}
      {previewType === 'text' && (
        <div className="rounded-sm border border-rule bg-surface overflow-hidden">
          <div className="p-2 border-b border-rule text-xs text-dim font-mono bg-surface-dim">
            Nội dung văn bản (Xem trước tối đa 8.000 ký tự):
          </div>
          <pre className="p-3 text-xs font-mono text-ink max-h-72 overflow-auto whitespace-pre-wrap leading-relaxed select-text">
            {previewText || '(Tệp văn bản trống)'}
          </pre>
        </div>
      )}

      {/* Xem trước âm thanh */}
      {previewType === 'audio' && previewUrl && (
        <div className="p-4 rounded-sm border border-rule bg-surface space-y-2">
          <span className="text-dim text-xs font-medium block">Phát âm thanh:</span>
          <audio controls src={previewUrl} className="w-full" />
        </div>
      )}

      {/* Xem trước video */}
      {previewType === 'video' && previewUrl && (
        <div className="rounded-sm border border-rule bg-surface overflow-hidden">
          <video controls src={previewUrl} className="w-full max-h-64" />
        </div>
      )}

      {/* Hộp thoại xem toàn màn hình */}
      {fullscreenPreview && previewUrl && (
        <div className="fixed inset-0 z-50 bg-ink/60 flex items-center justify-center p-4">
          <div className="bg-canvas border border-rule rounded-sm w-full max-w-5xl h-[85vh] flex flex-col overflow-hidden">
            <div className="flex items-center justify-between px-6 py-3.5 border-b border-rule shrink-0">
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="font-mono text-xs font-bold text-brand uppercase bg-brand/5 border border-brand/30 px-2 py-0.5 rounded-sm">
                  {previewType.toUpperCase()}
                </span>
                <h3 className="font-semibold text-ink text-sm truncate" title={getDisplayName(selected)}>
                  {getDisplayName(selected)}
                </h3>
              </div>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => void onDownload(selected)}
                  className="px-3 py-1.5 bg-brand hover:bg-brand-dim text-white text-xs font-medium rounded-sm transition-colors cursor-pointer"
                >
                  Tải về máy
                </button>
                <button
                  type="button"
                  onClick={() => setFullscreenPreview(false)}
                  aria-label="Đóng xem toàn màn hình"
                  className="text-dim hover:text-ink text-lg leading-none cursor-pointer p-1"
                  title="Đóng xem toàn màn hình"
                >
                  ✕
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-auto bg-surface p-4 flex items-center justify-center">
              {previewType === 'pdf' && (
                <iframe
                  src={previewUrl}
                  className="w-full h-full rounded-sm border border-rule"
                  title="Xem toàn màn hình PDF"
                />
              )}

              {previewType === 'image' && (
                <img
                  src={previewUrl}
                  alt={getDisplayName(selected)}
                  className="max-h-full max-w-full object-contain rounded-sm"
                />
              )}

              {previewType === 'text' && (
                <pre className="w-full h-full p-4 bg-canvas border border-rule rounded-sm text-xs font-mono text-ink overflow-auto whitespace-pre-wrap leading-relaxed select-text">
                  {previewText}
                </pre>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

