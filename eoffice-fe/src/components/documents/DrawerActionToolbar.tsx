// Thanh công cụ thao tác cố định ở đáy ngăn kéo chi tiết văn bản
import { DOCUMENT_STATUS_LABELS } from '../../constants/documentStatuses'

export interface DrawerActionToolbarProps {
  documentId: string | number
  document: Record<string, unknown> | null
  documentStatus: string
  mode?: 'initial_sign' | 'approve' | 'sign' | 'publish' | 'default'
  documentActions: string[]
  canEdit: boolean
  canRecall: boolean
  canDelete: boolean
  onWorkflowAction?: (act: string, docId: string | number) => void
  onSubmitClick: () => void
  onRecallClick: () => void
  onEditClick?: (doc: Record<string, unknown>) => void
  onDeleteClick: () => void
  onDownloadClick: () => void
  onClose: () => void
}

export default function DrawerActionToolbar({
  documentId,
  document,
  documentStatus,
  mode = 'default',
  documentActions,
  canEdit,
  canRecall,
  canDelete,
  onWorkflowAction,
  onSubmitClick,
  onRecallClick,
  onEditClick,
  onDeleteClick,
  onDownloadClick,
  onClose,
}: DrawerActionToolbarProps) {
  return (
    <div className="sticky bottom-0 z-20 bg-canvas border-t border-rule p-4 flex items-center justify-between gap-3">
      <div className="text-xs text-dim hidden sm:block">
        {mode === 'initial_sign'
          ? 'Rà soát kỹ thể thức trước khi ký nháy.'
          : mode === 'approve'
          ? 'Kiểm tra nội dung trước khi phê duyệt.'
          : `Trạng thái: ${DOCUMENT_STATUS_LABELS[documentStatus] ?? documentStatus}`}
      </div>

      <div className="flex items-center gap-2 w-full sm:w-auto justify-end flex-wrap">
        {/* Tùy biến nút theo mode hoặc theo documentActions */}
        {mode === 'initial_sign' ? (
          <>
            <button
              type="button"
              onClick={() => onWorkflowAction?.('initial_sign', documentId)}
              className="px-4 py-2 bg-brand hover:bg-brand-dim text-white text-xs font-semibold rounded-sm cursor-pointer transition-colors"
            >
              Ký nháy thể thức
            </button>
            <button
              type="button"
              onClick={() => onWorkflowAction?.('revision', documentId)}
              className="px-3.5 py-2 bg-warn/5 hover:bg-warn/10 border border-warn/30 text-warn text-xs rounded-sm cursor-pointer transition-colors font-medium"
            >
              Yêu cầu sửa
            </button>
            <button
              type="button"
              onClick={() => onWorkflowAction?.('reject', documentId)}
              className="px-3.5 py-2 bg-bad/5 hover:bg-bad/10 border border-bad/30 text-bad text-xs rounded-sm cursor-pointer transition-colors font-medium"
            >
              Từ chối
            </button>
          </>
        ) : mode === 'approve' ? (
          <>
            <button
              type="button"
              onClick={() => onWorkflowAction?.('approve', documentId)}
              className="px-4 py-2 bg-ok hover:bg-ok-dim text-white text-xs font-semibold rounded-sm cursor-pointer transition-colors"
            >
              Phê duyệt
            </button>
            <button
              type="button"
              onClick={() => onWorkflowAction?.('revision', documentId)}
              className="px-3.5 py-2 bg-warn/5 hover:bg-warn/10 border border-warn/30 text-warn text-xs rounded-sm cursor-pointer transition-colors font-medium"
            >
              Yêu cầu sửa
            </button>
            <button
              type="button"
              onClick={() => onWorkflowAction?.('reject', documentId)}
              className="px-3.5 py-2 bg-bad/5 hover:bg-bad/10 border border-bad/30 text-bad text-xs rounded-sm cursor-pointer transition-colors font-medium"
            >
              Từ chối
            </button>
          </>
        ) : mode === 'sign' ? (
          <>
            <button
              type="button"
              onClick={() => onWorkflowAction?.('approve', documentId)}
              className="px-4 py-2 bg-brand hover:bg-brand-dim text-white text-xs font-semibold rounded-sm cursor-pointer transition-colors"
            >
              Ký số phát hành
            </button>
            <button
              type="button"
              onClick={() => onWorkflowAction?.('reject', documentId)}
              className="px-3.5 py-2 bg-bad/5 hover:bg-bad/10 border border-bad/30 text-bad text-xs rounded-sm cursor-pointer transition-colors font-medium"
            >
              Từ chối
            </button>
          </>
        ) : (
          <>
            {documentActions.includes('submit') && canEdit && (
              <button
                type="button"
                onClick={onSubmitClick}
                className="px-4 py-2 bg-brand hover:bg-brand-dim text-white text-xs font-semibold rounded-sm cursor-pointer transition-colors"
              >
                {documentStatus === 'REJECTED' || documentStatus === 'NEEDS_REVISION' ? 'Nộp lại' : 'Trình duyệt'}
              </button>
            )}
            {documentActions.includes('recall') && canRecall && (
              <button
                type="button"
                onClick={onRecallClick}
                className="px-3.5 py-2 bg-warn/5 hover:bg-warn/10 border border-warn/30 text-warn text-xs font-medium rounded-sm cursor-pointer transition-colors"
              >
                Thu hồi duyệt
              </button>
            )}
            {documentActions.includes('edit') && onEditClick && document && canEdit && (
              <button
                type="button"
                onClick={() => onEditClick(document)}
                className="px-3.5 py-2 bg-surface hover:bg-surface-dim border border-rule text-ink text-xs font-medium rounded-sm cursor-pointer transition-colors"
              >
                Chỉnh sửa
              </button>
            )}
            {documentActions.includes('delete') && canDelete && (
              <button
                type="button"
                onClick={onDeleteClick}
                className="px-3.5 py-2 bg-bad/5 hover:bg-bad/10 border border-bad/30 text-bad text-xs font-medium rounded-sm cursor-pointer transition-colors"
              >
                Xóa dự thảo
              </button>
            )}
          </>
        )}

        <button
          type="button"
          onClick={onDownloadClick}
          className="px-3.5 py-2 bg-surface hover:bg-surface-dim border border-rule text-ink text-xs font-medium rounded-sm transition-colors cursor-pointer"
        >
          Tải văn bản
        </button>
        <button
          type="button"
          onClick={onClose}
          className="px-3.5 py-2 bg-surface hover:bg-surface-dim border border-rule text-ink text-xs font-medium rounded-sm transition-colors cursor-pointer"
        >
          Đóng
        </button>
      </div>
    </div>
  )
}

