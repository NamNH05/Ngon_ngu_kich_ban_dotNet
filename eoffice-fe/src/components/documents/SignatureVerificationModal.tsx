// Modal kiểm định 7 tiêu chí an toàn chữ ký số PKI trên tệp PDF
import { useEffect, useState } from 'react'
import documentsApi from '../../api/documents.api'
import type { SignatureVerificationResponse } from '../../api/types'
import AlertBanner from '../common/AlertBanner'
import StatusBadge from '../common/StatusBadge'

interface SignatureVerificationModalProps {
  documentId: string | number
  documentTitle?: string
  onClose: () => void
}

export default function SignatureVerificationModal({
  documentId,
  documentTitle,
  onClose,
}: SignatureVerificationModalProps) {
  const [data, setData] = useState<SignatureVerificationResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let isMounted = true
    setLoading(true)
    setError('')

    documentsApi
      .verifySignatures(documentId)
      .then((res) => {
        if (!isMounted) return
        setData(res as SignatureVerificationResponse)
      })
      .catch((err) => {
        if (!isMounted) return
        const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message
        setError(msg || 'Không thể kiểm định chữ ký số của văn bản này.')
      })
      .finally(() => {
        if (isMounted) setLoading(false)
      })

    return () => {
      isMounted = false
    }
  }, [documentId])

  return (
    <div className="fixed inset-0 z-50 bg-ink/50 flex items-center justify-center p-4">
      <div className="bg-canvas border border-rule rounded-sm max-w-3xl w-full p-6 flex flex-col max-h-[90vh] space-y-4">
        {/* Header Modal */}
        <div className="flex items-start justify-between border-b border-rule pb-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="p-1.5 rounded-sm bg-brand/5 border border-brand/30 text-brand">
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                </svg>
              </span>
              <h2 className="font-display font-bold text-ink text-base">
                Kiểm định 7 tiêu chí An toàn Chữ ký số PDF (DevSecOps)
              </h2>
            </div>
            <p className="text-dim text-xs truncate max-w-xl">
              {documentTitle || `Văn bản #${documentId}`}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-sm text-faint hover:text-ink hover:bg-surface transition-colors cursor-pointer"
          >
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Content Body */}
        <div className="overflow-y-auto space-y-4 pr-1">
          {loading && (
            <div className="py-12 flex flex-col items-center justify-center gap-3">
              <div className="w-8 h-8 border-2 border-brand border-t-transparent rounded-full animate-spin" />
              <p className="text-dim text-xs font-medium">
                Đang giải mã chứng thư và kiểm định 7 tiêu chí an toàn chữ ký số...
              </p>
            </div>
          )}

          {error && !loading && (
            <AlertBanner variant="bad" title={error}>
              Vui lòng kiểm tra lại trạng thái ban hành hoặc tệp PDF chính thức của văn bản.
            </AlertBanner>
          )}

          {data && !loading && (
            <>
              {/* Banner tổng quan kết quả kiểm định */}
              <div
                className={`p-4 rounded-sm border flex items-center justify-between ${
                  data.overallStatus === 'VALID'
                    ? 'bg-ok/5 border-ok/30 text-ok'
                    : data.overallStatus === 'WARNING' || data.overallStatus === 'INDETERMINATE'
                    ? 'bg-warn/5 border-warn/30 text-warn'
                    : 'bg-bad/5 border-bad/30 text-bad'
                }`}
              >
                <div className="flex items-center gap-3">
                  <StatusBadge
                    variant={
                      data.overallStatus === 'VALID'
                        ? 'ok'
                        : data.overallStatus === 'WARNING' || data.overallStatus === 'INDETERMINATE'
                        ? 'warn'
                        : 'bad'
                    }
                  >
                    {data.overallStatus === 'VALID' ? 'Hợp lệ' : 'Cảnh báo'}
                  </StatusBadge>
                  <div>
                    <h3 className="font-bold text-sm text-ink">
                      {data.overallStatus === 'VALID'
                        ? 'Chữ ký số hợp lệ & Nguyên vẹn'
                        : data.overallStatus === 'WARNING' || data.overallStatus === 'INDETERMINATE'
                        ? 'Chữ ký số cảnh báo / Cần xác minh thêm (INDETERMINATE)'
                        : 'Chữ ký số không hợp lệ / Tài liệu bị can thiệp'}
                    </h3>
                    <p className="text-xs text-dim mt-0.5">
                      {data.overallStatusDesc || data.summaryMessage || 'Kết quả kiểm tra từ chứng thư nội bộ'}
                    </p>
                  </div>
                </div>
                <div className="text-right">
                  <span className="text-xs font-semibold px-2.5 py-1 rounded-sm bg-canvas border border-rule text-ink tabular-nums">
                    {data.totalSignatures || (data.signatures?.length ?? 0)} chữ ký
                  </span>
                </div>
              </div>

              {/* Danh sách chữ ký */}
              {(!data.signatures || data.signatures.length === 0) ? (
                <div className="p-6 text-center text-faint text-xs bg-surface rounded-sm border border-rule">
                  Văn bản này chưa có chữ ký số điện tử nào trong tệp PDF.
                </div>
              ) : (
                data.signatures.map((sig, idx) => (
                  <div key={sig.index || idx} className="bg-surface border border-rule rounded-sm p-4 space-y-3">
                    <div className="flex items-start justify-between">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-ink text-sm">
                            {sig.signerName || 'Cán bộ ký'}
                          </span>
                          <StatusBadge variant={sig.fullyValid ? 'ok' : 'bad'}>
                            {sig.fullyValid ? 'Hợp lệ 100%' : 'Chưa đạt chuẩn'}
                          </StatusBadge>
                        </div>
                        <p className="text-dim text-xs mt-0.5">
                          {sig.signerTitle || 'Chức vụ'} {sig.organizationUnit ? `· ${sig.organizationUnit}` : ''}
                        </p>
                      </div>
                      <div className="text-right text-[11px] text-faint tabular-nums">
                        <div>Ký ngày: {sig.signDate ? new Date(sig.signDate).toLocaleString('vi-VN') : '-'}</div>
                        {sig.serialHex && <div className="font-mono text-[10px] mt-0.5">Serial: {sig.serialHex.slice(0, 16)}...</div>}
                      </div>
                    </div>

                    {/* Ma trận 7 tiêu chí DevSecOps */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-2 border-t border-rule">
                      {[
                        { label: 'Tính toàn vẹn (SHA-256 / CMS)', pass: sig.integrityPass, desc: 'Không bị sửa đổi sau khi ký' },
                        { label: 'Chuỗi tin cậy (Root CA)', pass: sig.chainPass, desc: 'Chứng thư thuộc CA phát hành hợp lệ' },
                        { label: 'Thời hạn hiệu lực', pass: sig.validityPass, desc: 'Chứng thư còn hạn tại thời điểm ký' },
                        { label: 'Mục đích sử dụng khóa', pass: sig.keyUsagePass, desc: 'Chữ ký số & Chống chối bỏ (non-repudiation)' },
                        { label: 'Trạng thái thu hồi (CRL)', pass: sig.revocationPass, desc: 'Chứng thư chưa từng bị thu hồi' },
                        { label: 'Vùng bao phủ ByteRange', pass: sig.coveragePass, desc: 'Bảo vệ toàn vẹn toàn bộ tệp PDF' },
                        { label: 'Đối chiếu định danh', pass: sig.identityPass, desc: 'Khớp người ký trong hồ sơ nhân sự' },
                      ].map((crit) => (
                        <div
                          key={crit.label}
                          className={`p-2.5 rounded-sm border flex items-center justify-between text-xs ${
                            crit.pass
                              ? 'bg-ok/5 border-ok/30 text-ink'
                              : 'bg-bad/5 border-bad/30 text-bad'
                          }`}
                        >
                          <div>
                            <div className="font-medium text-[11px]">{crit.label}</div>
                            <div className="text-[10px] text-faint">{crit.desc}</div>
                          </div>
                          <StatusBadge variant={crit.pass ? 'ok' : 'bad'} showDot={false}>
                            {crit.pass ? 'Đạt' : 'Chưa đạt'}
                          </StatusBadge>
                        </div>
                      ))}
                    </div>
                  </div>
                ))
              )}

              {/* Cảnh báo ghi nhận */}
              {data.warningsOrErrors && data.warningsOrErrors.length > 0 && (
                <AlertBanner variant="warn" title="Cảnh báo ghi nhận">
                  <ul className="list-disc list-inside space-y-0.5 text-[11px]">
                    {data.warningsOrErrors.map((w, i) => (
                      <li key={i}>{w}</li>
                    ))}
                  </ul>
                </AlertBanner>
              )}
            </>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end border-t border-rule pt-4">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 bg-brand text-white rounded-sm text-xs font-medium hover:bg-brand-dim transition-colors cursor-pointer"
          >
            Đóng
          </button>
        </div>
      </div>
    </div>
  )
}
