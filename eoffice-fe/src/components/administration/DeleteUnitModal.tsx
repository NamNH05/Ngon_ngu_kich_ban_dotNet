// Hộp thoại xác nhận xóa đơn vị trong cơ cấu tổ chức
import type { OrgNode } from '../../api/types'
import type { OrgTreeNodeData } from './orgTreeConstants'

export interface DeleteUnitModalProps {
  unit: OrgNode | OrgTreeNodeData
  childCount: number
  loading: boolean
  onClose: () => void
  onConfirm: () => Promise<void>
}

// Hiển thị thông tin đơn vị sắp xóa và cảnh báo nếu còn đơn vị con trực thuộc
export default function DeleteUnitModal({
  unit,
  childCount,
  loading,
  onClose,
  onConfirm,
}: DeleteUnitModalProps) {
  const name = (unit as OrgNode)?.nameVn || (unit as OrgTreeNodeData)?.name || 'Đơn vị'
  const code = unit.code

  return (
    <div className="fixed inset-0 bg-ink/40 flex items-center justify-center z-50 p-4">
      <div className="bg-canvas border border-rule rounded-sm w-full max-w-md p-6 space-y-4">
        <div className="flex items-center gap-3 text-bad">
          <div className="w-10 h-10 rounded-sm bg-bad/5 border border-bad/30 flex items-center justify-center shrink-0">
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
            </svg>
          </div>
          <div>
            <h3 className="font-display font-semibold text-ink text-base">Xác nhận xóa đơn vị</h3>
            <p className="text-dim text-xs mt-0.5">Hành động này sẽ xóa dữ liệu trên hệ thống.</p>
          </div>
        </div>

        <div className="p-3 rounded-sm bg-surface border border-rule text-xs space-y-1">
          <div><span className="text-dim">Đơn vị:</span> <span className="font-medium text-ink">{name}</span></div>
          <div><span className="text-dim">Mã:</span> <span className="font-mono text-ink">[{code}]</span></div>
        </div>

        {childCount > 0 && (
          <div className="p-3 rounded-sm bg-warn/5 border border-warn/30 text-warn text-xs">
            <strong>Cảnh báo:</strong> Đơn vị này hiện có <strong className="tabular-nums">{childCount}</strong> đơn vị con trực thuộc. Hãy đảm bảo các đơn vị con đã được chuyển hoặc xử lý trước khi xóa!
          </div>
        )}

        <div className="flex gap-2 pt-2 border-t border-rule">
          <button
            type="button"
            disabled={loading}
            onClick={onConfirm}
            className="flex-1 bg-bad hover:bg-bad/90 text-white text-xs font-medium py-2 rounded-sm cursor-pointer disabled:opacity-50 transition-colors"
          >
            {loading ? 'Đang xóa...' : 'Xác nhận xóa'}
          </button>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 bg-surface border border-rule text-dim hover:text-ink text-xs rounded-sm cursor-pointer"
          >
            Hủy
          </button>
        </div>
      </div>
    </div>
  )
}

