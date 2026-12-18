// Modal chỉnh sửa nội dung dự thảo và tạo phiên bản mới
import type { FormEvent } from 'react'
import AlertBanner from '../common/AlertBanner'

export interface RevisionInfo {
  actor?: string
  time?: string
  comment?: string
  leadershipInstruction?: string
}

export interface DocumentEditDraftModalProps {
  isOpen: boolean
  draftCode?: string
  documentId: string | number
  revisionInfo?: RevisionInfo | null
  editTitle: string
  setEditTitle: (val: string) => void
  editSummary: string
  setEditSummary: (val: string) => void
  editContent: string
  setEditContent: (val: string) => void
  editChangeSummary: string
  setEditChangeSummary: (val: string) => void
  editSaving: boolean
  onClose: () => void
  onSubmit: (e: FormEvent) => void
}

export default function DocumentEditDraftModal({
  isOpen,
  draftCode,
  documentId,
  revisionInfo,
  editTitle,
  setEditTitle,
  editSummary,
  setEditSummary,
  editContent,
  setEditContent,
  editChangeSummary,
  setEditChangeSummary,
  editSaving,
  onClose,
  onSubmit,
}: DocumentEditDraftModalProps) {
  if (!isOpen) return null

  return (
    <div className="fixed inset-0 z-50 bg-ink/50 flex items-center justify-center p-4">
      <div className="bg-canvas border border-rule rounded-sm max-w-2xl w-full max-h-[90vh] flex flex-col p-6 space-y-4">
        <div className="flex items-center justify-between border-b border-rule pb-3">
          <div>
            <h2 className="font-display font-bold text-ink text-base">Chỉnh sửa dự thảo văn bản</h2>
            <p className="text-dim text-xs mt-0.5 tabular-nums">Mã: {draftCode ?? documentId}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-faint hover:text-ink text-xs px-2 py-1 rounded-sm cursor-pointer font-medium"
          >
            Đóng
          </button>
        </div>

        {/* Thông tin yêu cầu chỉnh sửa */}
        {revisionInfo && (
          <div className="shrink-0">
            <AlertBanner
              variant="warn"
              title={`Ý kiến yêu cầu chỉnh sửa từ ${revisionInfo.actor}${revisionInfo.time ? ` · ${new Date(revisionInfo.time).toLocaleString('vi-VN')}` : ''}`}
            >
              <div className="space-y-1.5 mt-1">
                <p className="text-ink leading-relaxed bg-canvas p-2.5 rounded-sm border border-rule">
                  "{revisionInfo.comment || 'Vui lòng hoàn thiện nội dung theo yêu cầu của cấp phê duyệt.'}"
                </p>
                {revisionInfo.leadershipInstruction && (
                  <p className="text-xs text-brand font-medium">
                    Bút phê chỉ đạo: {revisionInfo.leadershipInstruction}
                  </p>
                )}
              </div>
            </AlertBanner>
          </div>
        )}

        <form onSubmit={onSubmit} className="space-y-3.5 overflow-y-auto pr-1 flex-1">
          <div>
            <label className="block text-dim text-xs mb-1 font-medium">
              Tiêu đề dự thảo <span className="text-bad">*</span>
            </label>
            <input
              type="text"
              required
              value={editTitle}
              onChange={(e) => setEditTitle(e.target.value)}
              className="w-full bg-canvas border border-rule rounded-sm px-3 py-2 text-xs text-ink focus:border-brand"
              placeholder="Nhập tiêu đề văn bản..."
            />
          </div>

          <div>
            <label className="block text-dim text-xs mb-1 font-medium">
              Trích yếu nội dung <span className="text-bad">*</span>
            </label>
            <textarea
              rows={2}
              required
              value={editSummary}
              onChange={(e) => setEditSummary(e.target.value)}
              className="w-full bg-canvas border border-rule rounded-sm px-3 py-2 text-xs text-ink focus:border-brand resize-none"
              placeholder="Tóm tắt ngắn gọn nội dung văn bản..."
            />
          </div>

          <div>
            <label className="block text-dim text-xs mb-1 font-medium">
              Nội dung chi tiết dự thảo
            </label>
            <textarea
              rows={3}
              value={editContent}
              onChange={(e) => setEditContent(e.target.value)}
              className="w-full bg-canvas border border-rule rounded-sm px-3 py-2 text-xs text-ink focus:border-brand resize-y"
              placeholder="Nhập hoặc dán nội dung chi tiết của văn bản..."
            />
          </div>

          <div>
            <label className="block text-dim text-xs mb-1 font-medium">
              Ghi chú nội dung thay đổi phiên bản mới (changeSummary)
            </label>
            <input
              type="text"
              value={editChangeSummary}
              onChange={(e) => setEditChangeSummary(e.target.value)}
              className="w-full bg-canvas border border-rule rounded-sm px-3 py-2 text-xs text-ink focus:border-brand"
              placeholder="Ví dụ: Đã bổ sung tiêu chí đánh giá theo ý kiến Trưởng phòng..."
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-rule">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 bg-surface hover:bg-surface-dim border border-rule text-ink text-xs font-medium rounded-sm transition-colors cursor-pointer"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={editSaving}
              className="px-4 py-2 bg-brand hover:bg-brand-dim disabled:opacity-50 text-white text-xs font-semibold rounded-sm transition-colors cursor-pointer"
            >
              {editSaving ? 'Đang lưu...' : 'Lưu & Tạo phiên bản mới'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

