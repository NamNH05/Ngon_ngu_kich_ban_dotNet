// Modal thu hồi văn bản đã ban hành chuyển sang trạng thái REVOKED
import { useState, type FormEvent } from 'react'
import axios from 'axios'
import documentsApi from '../../api/documents.api'
import AlertBanner from '../common/AlertBanner'

interface RevokeDocumentModalProps {
  documentId: string | number
  documentTitle: string
  officialNumber?: string
  onClose: () => void
  onSuccess: (message: string) => void
}

export default function RevokeDocumentModal({
  documentId,
  documentTitle,
  officialNumber,
  onClose,
  onSuccess,
}: RevokeDocumentModalProps) {
  const [comment, setComment] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    const trimmed = comment.trim()
    if (!trimmed || trimmed.length < 5) {
      return setError('Vui lòng nhập lý do thu hồi văn bản chi tiết (tối thiểu 5 ký tự).')
    }

    setSubmitting(true)
    setError('')
    try {
      await documentsApi.revoke(documentId, { comment: trimmed })
      onSuccess(`Đã thu hồi văn bản "${documentTitle}" thành công. Trạng thái văn bản đã chuyển sang REVOKED (Đã thu hồi).`)
      onClose()
    } catch (err: unknown) {
      if (axios.isAxiosError(err)) {
        const msg = err.response?.data?.message || 'Không thể thu hồi văn bản. Vui lòng kiểm tra lại quyền hạn hoặc trạng thái văn bản.'
        setError(msg)
      } else {
        setError('Đã xảy ra lỗi kết nối. Vui lòng thử lại sau.')
      }
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 bg-ink/50 flex items-center justify-center p-4">
      <div className="bg-canvas border border-rule rounded-sm p-6 max-w-md w-full space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-sm bg-bad/5 border border-bad/30 flex items-center justify-center text-bad">
              <svg className="w-4 h-4 text-bad" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
              </svg>
            </div>
            <div>
              <h2 className="font-display font-bold text-ink text-base">Thu hồi văn bản đã ban hành</h2>
              <p className="text-dim text-xs mt-0.5">Chuyển trạng thái văn bản sang REVOKED (Đã thu hồi)</p>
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

        <AlertBanner
          variant="bad"
          title={`Văn bản: ${officialNumber ? `[${officialNumber}] ` : ''}${documentTitle}`}
        >
          Hành động này sẽ chấm dứt hiệu lực thi hành của văn bản và niêm phong trong kho lưu trữ. Lý do thu hồi sẽ được hiển thị công khai tới tất cả các đơn vị tiếp nhận văn bản.
        </AlertBanner>

        {error && (
          <AlertBanner variant="bad">{error}</AlertBanner>
        )}

        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
          <div>
            <label className="block text-dim mb-1 font-medium">
              Lý do thu hồi văn bản <span className="text-bad">*</span>
            </label>
            <textarea
              rows={2}
              value={comment}
              onChange={(e) => {
                setComment(e.target.value)
                if (error) setError('')
              }}
              placeholder="Ví dụ: Phát hiện sai sót số liệu tại Phụ lục 2; chuẩn bị ban hành văn bản thay thế..."
              className="w-full bg-canvas border border-rule rounded-sm px-3 py-2 text-ink placeholder:text-faint focus:border-bad text-xs resize-y"
              autoFocus
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-rule">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="px-3.5 py-2 rounded-sm border border-rule text-dim hover:text-ink hover:bg-surface text-xs font-medium cursor-pointer transition-colors"
            >
              Hủy bỏ
            </button>
            <button
              type="submit"
              disabled={submitting || !comment.trim()}
              className="px-4 py-2 rounded-sm bg-bad hover:bg-bad/90 text-white text-xs font-medium transition-colors cursor-pointer disabled:opacity-50 flex items-center gap-1.5"
            >
              {submitting ? (
                <>
                  <svg className="w-3.5 h-3.5 animate-spin" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
                  </svg>
                  <span>Đang xử lý...</span>
                </>
              ) : (
                <span>Xác nhận thu hồi</span>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
