// Component giám sát và khởi tạo hạ tầng Root CA PKI nội bộ
import { useCallback, useEffect, useState } from 'react'
import adminPkiApi from '../../api/adminPki.api'
import type { PkiCaStatusResponse } from '../../api/types'
import { PKI_CA_STATE_LABELS, type PkiCaState } from '../../constants/pkiCa'
import { getErrorMessage } from '../../constants/errorCodes'
import StatusBadge, { type StatusBadgeVariant } from '../common/StatusBadge'

// Ánh xạ trạng thái Root CA sang biến thể StatusBadge
const STATE_VARIANT_MAP: Record<PkiCaState, StatusBadgeVariant> = {
  READY: 'ok',
  NOT_INITIALIZED: 'warn',
  EXPIRED: 'bad',
  RECOVERY_REQUIRED: 'bad',
}

// Hiển thị thông tin chứng thư Root CA và nút khởi tạo
export default function AdminPkiCard() {
  const [caStatus, setCaStatus] = useState<PkiCaStatusResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [successMsg, setSuccessMsg] = useState('')
  const [initializing, setInitializing] = useState(false)
  const [showConfirmModal, setShowConfirmModal] = useState(false)

  // Kiểm tra trạng thái Root CA hiện tại trên máy chủ
  const loadStatus = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const data = await adminPkiApi.status()
      setCaStatus(data)
    } catch (err: unknown) {
      const resp = (err as { response?: { data?: { message?: string; code?: string; errorCode?: string } } })?.response?.data
      const errCode = resp?.errorCode || resp?.code
      setError(getErrorMessage(errCode, resp?.message) || 'Không thể kiểm tra trạng thái Root CA.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void loadStatus()
  }, [loadStatus])

  // Gửi yêu cầu khởi tạo cặp khóa Root CA RSA 4096-bit
  const handleInitialize = async () => {
    setInitializing(true)
    setError('')
    setSuccessMsg('')
    try {
      const result = await adminPkiApi.initialize()
      setCaStatus(result)
      setSuccessMsg('Khởi tạo Root CA máy chủ thành công! Bộ khóa RSA 4096-bit và chứng thư số X.509 đã sẵn sàng.')
      setShowConfirmModal(false)
    } catch (err: unknown) {
      const resp = (err as { response?: { data?: { message?: string; code?: string; errorCode?: string } } })?.response?.data
      const errCode = resp?.errorCode || resp?.code
      if (errCode === 'PKI_CA_RECOVERY_REQUIRED') {
        setError(
          'Dữ liệu PKI không đồng bộ hoặc hỏng tệp (PKI_CA_RECOVERY_REQUIRED): Thư mục uploads/keystores/users/ trên máy chủ đã tồn tại chứng thư của người dùng hoặc dữ liệu khóa cũ bị lệch với ca.p12. Để đảm bảo an toàn cho các chữ ký cũ, hệ thống chặn tạo đè. Nếu muốn làm mới môi trường test, hãy dọn dẹp thư mục uploads/keystores/ trên backend rồi thử lại.'
        )
      } else {
        setError(getErrorMessage(errCode, resp?.message))
      }
    } finally {
      setInitializing(false)
    }
  }

  const stateKey: PkiCaState = (caStatus?.state || 'NOT_INITIALIZED') as PkiCaState
  const badgeVariant = STATE_VARIANT_MAP[stateKey] || 'warn'

  const formatDate = (isoString?: string | null) => {
    if (!isoString) return '—'
    try {
      return new Date(isoString).toLocaleString('vi-VN')
    } catch {
      return isoString
    }
  }

  return (
    <section className="bg-canvas border border-rule rounded-sm p-5 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-rule pb-3">
        <div>
          <h2 className="text-ink font-semibold text-base">Quản trị Root CA & Hạ tầng PKI</h2>
          <p className="text-dim text-sm mt-0.5">
            Giám sát tình trạng hoạt động của Root CA nội bộ Trường Đại học Điện Lực (EPU).
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => void loadStatus()}
            disabled={loading}
            className="px-3 py-1.5 rounded-sm border border-rule bg-surface text-dim hover:text-ink text-sm font-medium cursor-pointer disabled:opacity-50"
          >
            {loading ? 'Đang tải...' : 'Làm mới'}
          </button>
          {(caStatus?.canInitialize || stateKey === 'NOT_INITIALIZED' || stateKey === 'RECOVERY_REQUIRED') && (
            <button
              type="button"
              onClick={() => setShowConfirmModal(true)}
              disabled={initializing}
              className={`px-4 py-2 rounded-sm text-sm font-medium cursor-pointer disabled:opacity-50 transition-colors ${
                stateKey === 'RECOVERY_REQUIRED'
                  ? 'bg-warn hover:bg-warn/90 text-white'
                  : 'bg-brand text-white hover:bg-brand-dim'
              }`}
            >
              {initializing
                ? 'Đang khởi tạo...'
                : stateKey === 'RECOVERY_REQUIRED'
                ? 'Thử khởi tạo lại Root CA'
                : 'Khởi tạo Root CA'}
            </button>
          )}
        </div>
      </div>

      {error && (
        <div className="p-3.5 rounded-sm bg-bad/5 border border-bad/30 text-bad text-sm flex items-center justify-between">
          <span>{error}</span>
          <button type="button" onClick={() => setError('')} className="text-bad hover:underline ml-2 cursor-pointer">
            Đóng
          </button>
        </div>
      )}

      {successMsg && (
        <div className="p-3.5 rounded-sm bg-ok/5 border border-ok/30 text-ok text-sm flex items-center justify-between">
          <span>{successMsg}</span>
          <button type="button" onClick={() => setSuccessMsg('')} className="text-ok hover:underline ml-2 cursor-pointer">
            Đóng
          </button>
        </div>
      )}

      {loading && !caStatus ? (
        <div className="text-center py-6 text-faint text-sm">Đang kiểm tra chứng thư Root CA máy chủ...</div>
      ) : (
        <div className="space-y-3.5">
          {/* Trạng thái Root CA */}
          <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-sm bg-surface border border-rule">
            <div>
              <span className="text-xs text-dim block font-medium mb-1">Trạng thái Root CA</span>
              <StatusBadge variant={badgeVariant}>
                {PKI_CA_STATE_LABELS[stateKey] || stateKey}
              </StatusBadge>
            </div>
            <div className="text-right">
              <span className="text-xs text-dim block font-medium">Quyền khởi tạo</span>
              <span className="text-sm font-medium text-ink font-mono">
                {caStatus?.canInitialize ? 'Cho phép khởi tạo' : 'Đã khởi tạo (Khóa ghi đè)'}
              </span>
            </div>
          </div>

          {/* Chi tiết chứng thư */}
          {caStatus?.subject && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 text-sm">
              <div className="p-3.5 rounded-sm bg-surface border border-rule space-y-1.5 md:col-span-2">
                <span className="text-xs text-dim font-medium">Chủ thể chứng thư (Subject)</span>
                <p className="font-mono text-ink text-sm break-all bg-canvas p-2.5 rounded-sm border border-rule">
                  {caStatus.subject}
                </p>
              </div>

              <div className="p-3.5 rounded-sm bg-surface border border-rule space-y-1.5 md:col-span-2">
                <span className="text-xs text-dim font-medium">
                  Mã băm vân tay SHA-256 (Fingerprint)
                </span>
                <p className="font-mono text-brand text-sm break-all bg-canvas p-2.5 rounded-sm border border-rule select-all">
                  {caStatus.fingerprintSha256 || '—'}
                </p>
              </div>

              <div className="p-3.5 rounded-sm bg-surface border border-rule space-y-1.5">
                <span className="text-xs text-dim font-medium">Hiệu lực từ ngày (notBefore)</span>
                <p className="text-ink font-medium tabular-nums">{formatDate(caStatus.notBefore)}</p>
              </div>

              <div className="p-3.5 rounded-sm bg-surface border border-rule space-y-1.5">
                <span className="text-xs text-dim font-medium">Hiệu lực đến ngày (notAfter)</span>
                <p className="text-ink font-medium tabular-nums">{formatDate(caStatus.notAfter)}</p>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Hộp thoại xác nhận khởi tạo Root CA */}
      {showConfirmModal && (
        <div className="fixed inset-0 z-50 bg-ink/40 flex items-center justify-center p-4">
          <div className="bg-canvas border border-rule rounded-sm max-w-md w-full p-6 space-y-4">
            <div>
              <h3 className="font-semibold text-ink text-base">Xác nhận khởi tạo Root CA</h3>
            </div>
            <p className="text-sm text-dim leading-relaxed">
              Thao tác này sẽ kích hoạt máy chủ E-Office sinh cặp khóa RSA 4096-bit và chứng thư tự ký X.509 v3 của
              Trường Đại học Điện Lực. Các chứng thư cá nhân của cán bộ sẽ được tự động cấp phát dựa trên Root CA này.
            </p>
            <div className="flex justify-end gap-2.5 pt-3 border-t border-rule">
              <button
                type="button"
                onClick={() => setShowConfirmModal(false)}
                disabled={initializing}
                className="px-4 py-2 rounded-sm bg-surface border border-rule text-dim hover:text-ink text-sm cursor-pointer"
              >
                Hủy
              </button>
              <button
                type="button"
                onClick={handleInitialize}
                disabled={initializing}
                className="px-4 py-2 rounded-sm bg-brand text-white hover:bg-brand-dim text-sm cursor-pointer disabled:opacity-50 font-medium"
              >
                {initializing ? 'Đang tạo...' : 'Xác nhận tạo Root CA'}
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  )
}

