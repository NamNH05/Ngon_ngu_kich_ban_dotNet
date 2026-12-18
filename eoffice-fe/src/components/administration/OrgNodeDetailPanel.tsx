// Ngăn hiển thị thông tin chi tiết của đơn vị được chọn trong cây tổ chức
import { useMemo } from 'react'
import type { OrgNode } from '../../api/types'
import StatusBadge from '../common/StatusBadge'
import {
  type OrgTreeNodeData,
  normalizeTypeCd,
  NODE_TYPE_LABELS,
  NODE_TYPE_VARIANTS,
} from './orgTreeConstants'

export interface OrgNodeDetailPanelProps {
  selectedNode: OrgTreeNodeData | OrgNode
  rawNodes: OrgNode[]
  parentMap: Map<number | string, string>
  onSelectNode: (node: OrgNode | OrgTreeNodeData) => void
  onAddChild: (node: OrgNode | OrgTreeNodeData) => void
  onEdit: (node: OrgNode | OrgTreeNodeData) => void
  onDelete: (node: OrgNode | OrgTreeNodeData) => void
  onClose: () => void
}

// Hiển thị breadcrumb, thông số cơ bản, danh sách đơn vị con và nút thao tác
export default function OrgNodeDetailPanel({
  selectedNode,
  rawNodes,
  parentMap,
  onSelectNode,
  onAddChild,
  onEdit,
  onDelete,
  onClose,
}: OrgNodeDetailPanelProps) {
  const selectedUnitChildren = useMemo(() => {
    return rawNodes.filter((n) => n.parentId === selectedNode.id)
  }, [selectedNode, rawNodes])

  const selectedBreadcrumbs = useMemo(() => {
    const crumbs: OrgNode[] = []
    let currentId: number | null | undefined = (selectedNode as OrgNode).parentId
    while (currentId) {
      const found = rawNodes.find((n) => n.id === currentId)
      if (found) {
        crumbs.unshift(found)
        currentId = found.parentId
      } else {
        break
      }
    }
    return crumbs
  }, [selectedNode, rawNodes])

  const nodeName = (selectedNode as OrgNode).nameVn || (selectedNode as OrgTreeNodeData).name
  const nodeNameEn =
    (selectedNode as OrgNode).nameEn || (selectedNode as unknown as { nameEn?: string }).nameEn
  const nodeType = (selectedNode as OrgNode).typeCd || (selectedNode as OrgTreeNodeData).type
  const normType = normalizeTypeCd(nodeType)
  const badgeVariant = NODE_TYPE_VARIANTS[normType] || 'neutral'
  const typeLabel = NODE_TYPE_LABELS[normType] || 'Đơn vị'

  return (
    <div className="bg-canvas border border-rule rounded-sm p-5 space-y-4 self-start">
      <div className="flex items-center justify-between border-b border-rule pb-3">
        <h3 className="font-display font-semibold text-ink text-sm">Chi tiết đơn vị</h3>
        <button
          type="button"
          onClick={onClose}
          className="text-dim hover:text-ink text-xs cursor-pointer p-1"
          title="Đóng chi tiết"
        >
          ✕
        </button>
      </div>

      {selectedBreadcrumbs.length > 0 && (
        <div className="flex flex-wrap items-center gap-1 text-xs text-dim bg-surface p-2 rounded-sm border border-rule">
          {selectedBreadcrumbs.map((crumb, idx) => (
            <span key={crumb.id} className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => onSelectNode(crumb)}
                className="text-dim hover:text-brand underline cursor-pointer truncate max-w-[120px]"
              >
                {crumb.nameVn}
              </button>
              {idx < selectedBreadcrumbs.length - 1 && <span>›</span>}
            </span>
          ))}
          <span>›</span>
          <span className="font-bold text-ink">{nodeName}</span>
        </div>
      )}

      <div>
        <StatusBadge variant={badgeVariant} showDot={false} className="font-mono font-bold mb-1.5">
          {typeLabel}
        </StatusBadge>
        <h4 className="text-ink font-bold text-base leading-snug">{nodeName}</h4>
        {nodeNameEn && <p className="text-dim text-xs mt-0.5">{nodeNameEn}</p>}
      </div>

      <div className="space-y-2 text-xs border-t border-rule pt-3 text-dim">
        <div className="flex justify-between py-1 border-b border-rule/60">
          <span className="text-dim">Mã đơn vị:</span>
          <span className="font-mono font-medium text-ink bg-surface px-1.5 py-0.5 rounded-sm border border-rule">
            {selectedNode.code}
          </span>
        </div>
        <div className="flex justify-between py-1 border-b border-rule/60">
          <span className="text-dim">Đơn vị cấp trên:</span>
          <span className="text-ink text-right font-medium">
            {(selectedNode as OrgNode).parentId
              ? parentMap.get((selectedNode as OrgNode).parentId!) || `ID #${(selectedNode as OrgNode).parentId}`
              : '— (Cấp gốc cao nhất)'}
          </span>
        </div>
        <div className="flex justify-between py-1 border-b border-rule/60">
          <span className="text-dim">Thứ tự hiển thị:</span>
          <span className="font-mono tabular-nums text-ink">
            {(selectedNode as OrgNode).orgOrder ?? (selectedNode as unknown as { orgOrder?: number }).orgOrder ?? 0}
          </span>
        </div>
        <div className="flex justify-between py-1">
          <span className="text-dim">Số đơn vị trực thuộc:</span>
          <span className="font-semibold tabular-nums text-brand">{selectedUnitChildren.length}</span>
        </div>
      </div>

      {selectedUnitChildren.length > 0 && (
        <div className="border-t border-rule pt-3">
          <span className="text-dim text-xs font-medium block mb-2">
            Danh sách đơn vị trực thuộc ({selectedUnitChildren.length}):
          </span>
          <div className="space-y-1 max-h-48 overflow-y-auto pr-1">
            {selectedUnitChildren.map((c) => (
              <div
                key={c.id}
                onClick={() => onSelectNode(c)}
                className="p-2 rounded-sm bg-surface border border-rule hover:border-brand text-xs flex items-center justify-between cursor-pointer transition-colors"
              >
                <div className="flex items-center gap-1.5 truncate">
                  <span className="truncate text-ink font-medium">{c.nameVn}</span>
                </div>
                <span className="font-mono text-dim text-xs ml-1 bg-canvas px-1 rounded-sm border border-rule">
                  {c.code}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="flex flex-wrap gap-2 pt-3 border-t border-rule">
        <button
          type="button"
          onClick={() => onAddChild(selectedNode)}
          className="flex-1 bg-ok/5 hover:bg-ok/10 text-ok border border-ok/30 text-xs py-2 px-2.5 rounded-sm flex items-center justify-center gap-1 cursor-pointer transition-colors font-medium"
        >
          + Thêm đơn vị con
        </button>
        <button
          type="button"
          onClick={() => onEdit(selectedNode)}
          className="bg-brand/5 hover:bg-brand/10 text-brand border border-brand/30 text-xs py-2 px-3 rounded-sm cursor-pointer transition-colors font-medium"
        >
          Sửa
        </button>
        {selectedNode.id !== 0 && (
          <button
            type="button"
            onClick={() => onDelete(selectedNode)}
            className="bg-bad/5 hover:bg-bad/10 text-bad border border-bad/30 text-xs py-2 px-3 rounded-sm cursor-pointer transition-colors font-medium"
          >
            Xóa
          </button>
        )}
      </div>
    </div>
  )
}

