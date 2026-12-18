// Modal xác minh tính toàn vẹn mã băm SHA-256 của tệp PDF ban hành
export interface DocumentIntegrityModalProps {
  verifyingDoc: {
    id?: string | number
    title?: string
    officialNumber?: string
    [key: string]: unknown
  } | null
  integrityResult: {
    valid: boolean
    hash?: string
    checking: boolean
  } | null
  onClose: () => void
  onOpenSignatureVerification: (docId: string | number) => void
}

export default function DocumentIntegrityModal({
  verifyingDoc,
  integrityResult,
  onClose,
  onOpenSignatureVerification,
}: DocumentIntegrityModalProps) {
  if (!verifyingDoc) return null

  return (
    <div className="fixed inset-0 z-50 bg-ink/50 flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-canvas border border-rule rounded-sm p-6 space-y-4">
        <div className="flex items-center justify-between border-b border-rule pb-3">
          <h3 className="font-display font-bold text-ink text-sm flex items-center gap-2">
            <svg className="w-4 h-4 text-brand" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
            </svg>
            Xác minh tính toàn vẹn văn bản
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="text-faint hover:text-ink cursor-pointer text-xs font-medium"
          >
            Đóng
          </button>
        </div>

        <div className="space-y-3 text-xs">
          <div>
            <span className="text-faint text-[11px] font-semibold block">Văn bản kiểm tra:</span>
            <p className="font-semibold text-ink mt-0.5">{verifyingDoc.title}</p>
            <span className="font-mono tabular-nums text-brand font-medium block mt-0.5">
              Số hiệu: {verifyingDoc.officialNumber || 'Chưa cấp số'}
            </span>
          </div>

          {integrityResult?.checking ? (
            <div className="p-4 rounded-sm bg-surface border border-rule text-center text-dim space-y-2">
              <div className="animate-spin w-6 h-6 border-2 border-brand border-t-transparent rounded-full mx-auto" />
              <p>Đang đối soát mã băm SHA-256 từ tệp PDF chính thức...</p>
            </div>
          ) : integrityResult?.valid ? (
            <div className="p-4 rounded-sm bg-ok/5 border border-ok/30 space-y-2">
              <div className="text-ok font-bold text-sm flex items-center gap-2">
                Chứng thực toàn vẹn hợp lệ
              </div>
              <p className="text-dim text-[11px] leading-relaxed">
                Tệp PDF văn bản chính thức khớp hoàn toàn với chứng thư số niêm phong PAdES. Nội dung văn bản không bị can thiệp hay sửa đổi trái phép sau khi ban hành.
              </p>
              {integrityResult.hash && (
                <div className="pt-1">
                  <span className="text-faint text-[11px] block">Mã băm SHA-256:</span>
                  <code className="text-[11px] font-mono tabular-nums text-ink break-all block bg-surface p-1.5 rounded-sm border border-rule">
                    {integrityResult.hash}
                  </code>
                </div>
              )}
            </div>
          ) : (
            <div className="p-4 rounded-sm bg-bad/5 border border-bad/30 space-y-2">
              <div className="text-bad font-bold text-sm flex items-center gap-2">
                Cảnh báo vi phạm tính toàn vẹn
              </div>
              <p className="text-bad text-[11px] leading-relaxed font-semibold">
                Tệp tin đã bị can thiệp hoặc chỉnh sửa trái phép! Mã băm SHA-256 không trùng khớp với bản ghi phát hành ban đầu.
              </p>
            </div>
          )}
        </div>

        <div className="flex items-center justify-between pt-2 border-t border-rule">
          <button
            type="button"
            onClick={() => {
              if (verifyingDoc?.id) {
                onOpenSignatureVerification(verifyingDoc.id)
                onClose()
              }
            }}
            className="px-3.5 py-2 bg-brand/5 hover:bg-brand/10 text-brand border border-brand/30 text-xs rounded-sm font-medium transition-colors cursor-pointer"
          >
            Kiểm định chữ ký số (7 tiêu chí)
          </button>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 bg-surface border border-rule text-ink text-xs rounded-sm cursor-pointer hover:bg-surface-dim"
          >
            Đóng
          </button>
        </div>
      </div>
    </div>
  )
}

