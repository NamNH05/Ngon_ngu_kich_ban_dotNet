// Tab nhập bút phê chỉ đạo và chọn đơn vị chủ trì khi Lãnh đạo phê duyệt
import type { OrgNode } from '../../api/types'

export interface LeaderApproveTabProps {
  leadershipInstruction: string
  setLeadershipInstruction: (v: string) => void
  assignedOrgNodeId?: number
  setAssignedOrgNodeId: (v?: number) => void
  orgNodes: OrgNode[]
}

export default function LeaderApproveTab({
  leadershipInstruction,
  setLeadershipInstruction,
  assignedOrgNodeId,
  setAssignedOrgNodeId,
  orgNodes,
}: LeaderApproveTabProps) {
  return (
    <div className="space-y-3 p-3 bg-surface border border-rule rounded-sm">
      <div>
        <label className="block text-dim text-[11px] font-medium mb-1">
          Bút phê chỉ đạo của Lãnh đạo (leadershipInstruction)
        </label>
        <input
          type="text"
          value={leadershipInstruction}
          onChange={(e) => setLeadershipInstruction(e.target.value)}
          placeholder="Ví dụ: Giao Khoa CNTT phối hợp Phòng Đào tạo tổ chức triển khai..."
          className="w-full bg-canvas border border-rule rounded-sm px-3 py-1.5 text-xs text-ink focus:border-brand"
        />
      </div>
      <div>
        <label className="block text-dim text-[11px] font-medium mb-1">
          Đơn vị chủ trì / phối hợp thực hiện (assignedOrgNodeId)
        </label>
        <select
          value={assignedOrgNodeId ?? ''}
          onChange={(e) => setAssignedOrgNodeId(e.target.value ? Number(e.target.value) : undefined)}
          className="w-full bg-canvas border border-rule rounded-sm px-3 py-1.5 text-xs text-ink focus:border-brand cursor-pointer"
        >
          <option value="">-- Mặc định (Theo đơn vị ban hành văn bản) --</option>
          {orgNodes.map((node) => (
            <option key={node.id} value={node.id}>
              {node.nameVn || node.name || node.code || `Đơn vị #${node.id}`}
            </option>
          ))}
        </select>
      </div>
    </div>
  )
}

