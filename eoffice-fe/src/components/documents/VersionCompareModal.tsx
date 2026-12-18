// Modal đối chiếu sai khác giữa hai phiên bản văn bản
import { useState, useEffect } from 'react'
import documentsApi from '../../api/documents.api'
import AlertBanner from '../common/AlertBanner'

interface VersionCompareModalProps {
  documentId: string | number
  fromVersion: number
  toVersion: number
  availableVersions: Array<{ versionNumber?: number; title?: string; createdDate?: string }>
  onClose: () => void
}

export default function VersionCompareModal({
  documentId,
  fromVersion: initialFrom,
  toVersion: initialTo,
  availableVersions,
  onClose,
}: VersionCompareModalProps) {
  const [fromVer, setFromVer] = useState(initialFrom)
  const [toVer, setToVer] = useState(initialTo)
  const [comparison, setComparison] = useState<Record<string, unknown> | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let mounted = true
    setLoading(true)
    setError('')
    documentsApi
      .compareVersions(documentId, fromVer, toVer)
      .then((res) => {
        if (!mounted) return
        const data = ((res as unknown as { data?: Record<string, unknown> })?.data ?? res) as unknown as Record<string, unknown>
        setComparison(data)
      })
      .catch(() => {
        if (!mounted) return
        setError('Không thể tải dữ liệu so sánh phiên bản.')
      })
      .finally(() => {
        if (mounted) setLoading(false)
      })

    return () => {
      mounted = false
    }
  }, [documentId, fromVer, toVer])

  // Extract from/to details
  const fromTitle =
    (comparison?.fromTitle as string) ??
    (comparison?.sourceTitle as string) ??
    (comparison?.oldTitle as string) ??
    ''
  const toTitle =
    (comparison?.toTitle as string) ??
    (comparison?.targetTitle as string) ??
    (comparison?.newTitle as string) ??
    ''

  const fromSummary =
    (comparison?.fromSummary as string) ??
    (comparison?.sourceSummary as string) ??
    (comparison?.oldSummary as string) ??
    ''
  const toSummary =
    (comparison?.toSummary as string) ??
    (comparison?.targetSummary as string) ??
    (comparison?.newSummary as string) ??
    ''

  const fromContent =
    (comparison?.fromContent as string) ??
    (comparison?.sourceContent as string) ??
    (comparison?.oldContent as string) ??
    ''
  const toContent =
    (comparison?.toContent as string) ??
    (comparison?.targetContent as string) ??
    (comparison?.newContent as string) ??
    ''

  return (
    <div className="fixed inset-0 z-50 bg-ink/50 flex items-center justify-center p-4">
      <div className="bg-canvas border border-rule rounded-sm max-w-4xl w-full max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="p-5 border-b border-rule flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-sm bg-brand/5 border border-brand/30 flex items-center justify-center text-brand">
              <svg className="w-4 h-4 text-brand" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4" />
              </svg>
            </div>
            <div>
              <h2 className="font-display font-bold text-ink text-base">So sánh sai khác giữa các phiên bản</h2>
              <p className="text-dim text-xs mt-0.5 tabular-nums">Văn bản #{documentId}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="px-2 py-0.5 rounded-sm border border-rule text-dim hover:text-ink hover:bg-surface text-xs font-medium cursor-pointer transition-colors"
          >
            Đóng
          </button>
        </div>

        {/* Bộ chọn phiên bản */}
        <div className="px-5 py-3 bg-surface border-b border-rule flex items-center gap-4 text-xs">
          <div className="flex items-center gap-2">
            <span className="text-dim font-medium">Bản gốc:</span>
            <select
              value={fromVer}
              onChange={(e) => setFromVer(Number(e.target.value))}
              className="bg-canvas border border-rule rounded-sm px-2.5 py-1 text-ink text-xs focus:border-brand tabular-nums"
            >
              {availableVersions.map((v) => (
                <option key={v.versionNumber} value={v.versionNumber}>
                  Phiên bản {v.versionNumber}
                </option>
              ))}
            </select>
          </div>

          <span className="text-dim text-xs font-medium">đến</span>

          <div className="flex items-center gap-2">
            <span className="text-dim font-medium">Bản so sánh:</span>
            <select
              value={toVer}
              onChange={(e) => setToVer(Number(e.target.value))}
              className="bg-canvas border border-rule rounded-sm px-2.5 py-1 text-ink text-xs focus:border-brand tabular-nums"
            >
              {availableVersions.map((v) => (
                <option key={v.versionNumber} value={v.versionNumber}>
                  Phiên bản {v.versionNumber}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Nội dung đối chiếu */}
        <div className="p-5 flex-1 overflow-y-auto space-y-5">
          {loading ? (
            <div className="py-16 text-center text-faint text-xs">Đang đối chiếu dữ liệu 2 phiên bản...</div>
          ) : error ? (
            <AlertBanner variant="bad">{error}</AlertBanner>
          ) : (
            <>
              {/* Tiêu đề */}
              <div>
                <h3 className="text-xs font-semibold text-dim mb-2">Tiêu đề văn bản</h3>
                <div className="grid grid-cols-2 gap-3">
                  <div className="p-3 rounded-sm bg-surface border border-rule">
                    <div className="text-[11px] text-faint mb-1 tabular-nums">Phiên bản {fromVer}</div>
                    <div className="text-xs text-ink">{fromTitle || '—'}</div>
                  </div>
                  <div className={`p-3 rounded-sm border ${fromTitle !== toTitle && toTitle ? 'border-brand bg-brand/5' : 'border-rule bg-surface'}`}>
                    <div className="text-[11px] text-faint mb-1 tabular-nums">Phiên bản {toVer}</div>
                    <div className="text-xs text-ink">{toTitle || '—'}</div>
                  </div>
                </div>
              </div>

              {/* Trích yếu */}
              <div>
                <h3 className="text-xs font-semibold text-dim mb-2">Trích yếu nội dung</h3>
                <div className="grid grid-cols-2 gap-3">
                  <div className="p-3 rounded-sm bg-surface border border-rule">
                    <div className="text-[11px] text-faint mb-1 tabular-nums">Phiên bản {fromVer}</div>
                    <div className="text-xs text-ink whitespace-pre-wrap leading-relaxed">{fromSummary || '—'}</div>
                  </div>
                  <div className={`p-3 rounded-sm border ${fromSummary !== toSummary && toSummary ? 'border-brand bg-brand/5' : 'border-rule bg-surface'}`}>
                    <div className="text-[11px] text-faint mb-1 tabular-nums">Phiên bản {toVer}</div>
                    <div className="text-xs text-ink whitespace-pre-wrap leading-relaxed">{toSummary || '—'}</div>
                  </div>
                </div>
              </div>

              {/* Nội dung chi tiết */}
              {(fromContent || toContent) && (
                <div>
                  <h3 className="text-xs font-semibold text-dim mb-2">Nội dung chi tiết</h3>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="p-3 rounded-sm bg-surface border border-rule">
                      <div className="text-[11px] text-faint mb-1 tabular-nums">Phiên bản {fromVer}</div>
                      <div className="text-xs text-ink whitespace-pre-wrap leading-relaxed">{fromContent || '—'}</div>
                    </div>
                    <div className={`p-3 rounded-sm border ${fromContent !== toContent && toContent ? 'border-brand bg-brand/5' : 'border-rule bg-surface'}`}>
                      <div className="text-[11px] text-faint mb-1 tabular-nums">Phiên bản {toVer}</div>
                      <div className="text-xs text-ink whitespace-pre-wrap leading-relaxed">{toContent || '—'}</div>
                    </div>
                  </div>
                </div>
              )}

              {/* Dữ liệu thay đổi dạng thô nếu API trả cấu trúc khác */}
              {comparison && !fromTitle && !toTitle && (
                <div className="p-3 rounded-sm bg-surface border border-rule">
                  <div className="text-[11px] text-faint mb-2">Chi tiết thay đổi trả về từ hệ thống:</div>
                  <div className="text-[11px] text-dim whitespace-pre-wrap">
                    {typeof comparison === 'object' && comparison !== null
                      ? Object.entries(comparison as Record<string, unknown>).map(([k, v]) => `${k}: ${String(v)}`).join('\n')
                      : String(comparison)}
                  </div>
                </div>
              )}
            </>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-rule flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="bg-surface border border-rule hover:bg-surface-dim text-ink text-xs font-medium px-4 py-2 rounded-sm transition-colors cursor-pointer"
          >
            Đóng
          </button>
        </div>
      </div>
    </div>
  )
}
