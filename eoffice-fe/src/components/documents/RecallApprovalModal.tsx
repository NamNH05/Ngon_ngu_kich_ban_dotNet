// Modal thu hồi yêu cầu duyệt để đưa văn bản về trạng thái dự thảo
import { useState, type FormEvent } from 'react'
import axios from 'axios'
import documentsApi from '../../api/documents.api'
import AlertBanner from '../common/AlertBanner'

interface RecallApprovalModalProps {
  documentId: string | number
  documentTitle: string
  onClose: () => void
  onSuccess: (message: string) => void
}

export default function RecallApprovalModal({
  documentId,
  documentTitle,
  onClose,
  onSuccess,
}: RecallApprovalModalProps) {
  const [recallReason, setRecallReason] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    if (!recallReason.trim()) {
      return setError('Vui lòng nhập lý do thu hồi văn bản.')
    }

    setSubmitting(true)
    setError('')
    try {
      await documentsApi.recallApproval(documentId, {
        recallReason: recallReason.trim(),
      })
      onSuccess(`Đã thu hồi yêu cầu duyệt cho văn bản #${documentId}. Văn bản đã quay về trạng thái Dự thảo.`)
      onClose()
    } catch (err: unknown) {
      if (axios.isAxiosError(err)) {
        const msg =
          err.response?.data?.message ||
          (err.response?.data?.errorCode === 'DOCUMENT_CANNOT_RECALL'
            ? 'Không thể thu hồi vì người duyệt đã bắt đầu xử lý văn bản này.'
            : 'Thu hồi yêu cầu duyệt thất bại. Vui lòng thử lại.')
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
            <div className="w-9 h-9 rounded-sm bg-warn/5 border border-warn/30 flex items-center justify-center text-warn">
              <svg className="w-4 h-4 text-warn" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M3 10h10a5 5 0 015 5v2m0 0l-4-4m4 4l4-4" />
              </svg>
            </div>
            <div>
              <h2 className="font-display font-bold text-ink text-base">Thu hồi yêu cầu duyệt</h2>
              <p className="text-dim text-xs mt-0.5">Đưa văn bản quay lại trạng thái Dự thảo (DRAFT)</p>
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

        <div className="p-3 rounded-sm bg-surface border border-rule space-y-1">
          <div className="text-faint text-[11px] font-semibold">Văn bản thu hồi</div>
          <div className="text-ink text-xs font-medium line-clamp-2">{documentTitle}</div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-dim text-xs mb-1 font-medium">
              Lý do thu hồi <span className="text-bad">*</span>
            </label>
            <textarea
              required
              rows={2}
              value={recallReason}
              onChange={(e) => setRecallReason(e.target.value)}
              placeholder="Ví dụ: Cần bổ sung lại bảng phụ lục đính kèm hoặc sửa số liệu..."
              className="w-full bg-canvas border border-rule rounded-sm px-3 py-2 text-ink text-xs focus:border-brand resize-y"
            />
          </div>

          {error && (
            <AlertBanner variant="bad">{error}</AlertBanner>
          )}

          <div className="flex gap-2 pt-2 justify-end">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="bg-surface border border-rule hover:bg-surface-dim text-dim text-xs font-medium px-4 py-2 rounded-sm transition-colors cursor-pointer"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="bg-warn hover:bg-warn/90 text-white text-xs font-medium px-5 py-2 rounded-sm disabled:opacity-50 transition-colors cursor-pointer"
            >
              {submitting ? 'Đang xử lý...' : 'Xác nhận thu hồi'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
