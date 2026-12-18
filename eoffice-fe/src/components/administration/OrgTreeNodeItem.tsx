// Component hiển thị một nút đệ quy trong sơ đồ cây cơ cấu tổ chức
import { useState } from 'react'
import StatusBadge from '../common/StatusBadge'
import {
  type OrgTreeNodeData,
  NODE_TYPE_LABELS,
  NODE_TYPE_VARIANTS,
  TREE_INDENT,
} from './orgTreeConstants'

export type { OrgRoleGroup, OrgTreeNodeData } from './orgTreeConstants'

export interface OrgTreeNodeProps {
  node: OrgTreeNodeData
  depth?: number
  onSelect: (node: OrgTreeNodeData) => void
  selected: number | string | null
  onEdit?: (node: OrgTreeNodeData) => void
  onAddChild?: (node: OrgTreeNodeData) => void
  onDelete?: (node: OrgTreeNodeData) => void
}

// Hiển thị nút đơn vị cùng các nút con và thao tác nhanh
export default function OrgTreeNodeItem({
  node,
  depth = 0,
  onSelect,
  selected,
  onEdit,
  onAddChild,
  onDelete,
}: OrgTreeNodeProps) {
  const [expanded, setExpanded] = useState(depth < 2)
  const hasChildren = Boolean(node.children && node.children.length > 0)
  const isSelected = selected === node.id
  const badgeVariant = NODE_TYPE_VARIANTS[node.type] || 'neutral'

  return (
    <div className="relative">
      {depth > 0 && (
        <>
          <div
            className="absolute top-0 w-px border-l border-rule"
            style={{ height: '24px', left: `${(depth - 1) * TREE_INDENT + 16}px` }}
          />
          <div
            className="absolute h-px border-b border-rule"
            style={{ top: '24px', left: `${(depth - 1) * TREE_INDENT + 16}px`, width: `${TREE_INDENT - 16}px` }}
          />
        </>
      )}

      <div className="flex items-start gap-1" style={{ paddingLeft: `${depth * TREE_INDENT}px` }}>
        {hasChildren ? (
          <button
            type="button"
            onClick={e => {
              e.stopPropagation()
              setExpanded(v => !v)
            }}
            className="w-5 h-5 mt-2.5 shrink-0 rounded-sm bg-surface border border-rule hover:border-brand text-dim hover:text-brand flex items-center justify-center transition-colors cursor-pointer"
            title={expanded ? 'Thu gọn nhánh con' : 'Mở rộng nhánh con'}
          >
            <svg
              className={`w-3 h-3 transition-transform duration-200 ${expanded ? 'rotate-90' : ''}`}
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={2.5}
            >
              <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
            </svg>
          </button>
        ) : (
          <div className="w-5 h-5 shrink-0" />
        )}

        <div
          onClick={() => onSelect(node)}
          className={`flex-1 p-2.5 rounded-sm border transition-colors cursor-pointer flex items-center justify-between group my-1 ${
            isSelected
              ? 'bg-brand/5 border-brand'
              : 'bg-canvas border-rule hover:border-brand/50 hover:bg-surface/60'
          }`}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <StatusBadge variant={badgeVariant} showDot={false} className="font-mono font-semibold shrink-0">
              {NODE_TYPE_LABELS[node.type] || node.type}
            </StatusBadge>
            <div className="truncate">
              <span className="font-semibold text-ink text-xs mr-2">{node.name}</span>
              <span className="text-xs text-dim font-mono bg-surface px-1.5 py-0.5 rounded-sm border border-rule">
                {node.code}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-1 shrink-0 opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 transition-opacity" onClick={e => e.stopPropagation()}>
            {onEdit && (
              <button
                type="button"
                onClick={() => onEdit(node)}
                className="p-1.5 text-dim hover:text-brand hover:bg-surface rounded-sm transition-colors cursor-pointer"
                title="Chỉnh sửa đơn vị"
              >
                <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
                </svg>
              </button>
            )}
            <button
              type="button"
              onClick={() => onAddChild?.(node)}
              className="p-1.5 text-dim hover:text-ok hover:bg-surface rounded-sm transition-colors cursor-pointer"
              title="Thêm đơn vị con trực thuộc"
            >
              <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
              </svg>
            </button>
            {onDelete && node.id !== 0 && (
              <button
                type="button"
                onClick={() => onDelete(node)}
                className="p-1.5 text-dim hover:text-bad hover:bg-surface rounded-sm transition-colors cursor-pointer"
                title="Xóa đơn vị"
              >
                <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                </svg>
              </button>
            )}
          </div>
        </div>
      </div>

      {expanded && hasChildren && (
        <div className="relative">
          <div
            className="absolute w-px border-l border-rule"
            style={{ left: `${depth * TREE_INDENT + 16}px`, top: 0, bottom: '14px' }}
          />
          {node.children?.map(child => (
            <OrgTreeNodeItem
              key={child.id}
              node={child}
              depth={depth + 1}
              onSelect={onSelect}
              selected={selected}
              onEdit={onEdit}
              onAddChild={onAddChild}
              onDelete={onDelete}
            />
          ))}
        </div>
      )}
    </div>
  )
}

