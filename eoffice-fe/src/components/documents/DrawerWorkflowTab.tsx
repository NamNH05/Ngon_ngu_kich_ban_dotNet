// Tab hiển thị tiến trình luồng và nhật ký xử lý trong ngăn kéo hồ sơ
import type { TimelineItem } from '../../api/types'

const WORKFLOW_STEPS = [
  { key: 'DRAFT', label: 'Dự thảo', desc: 'Soạn thảo & đính kèm tệp' },
  { key: 'SUBMITTED', label: 'Trình duyệt', desc: 'Gửi yêu cầu phê duyệt' },
  { key: 'INITIAL_SIGNED', label: 'Ký nháy thể thức', desc: 'Chuyên viên thẩm định' },
  { key: 'APPROVED', label: 'Ký duyệt', desc: 'Lãnh đạo phê duyệt' },
  { key: 'PUBLISHED', label: 'Cấp số & Ban hành', desc: 'Văn thư vào sổ & phát hành' },
]

export interface DrawerWorkflowTabProps {
  documentStatus: string
  timeline: TimelineItem[]
  workflowLogs: TimelineItem[]
  isPublicDoc?: boolean
}

export default function DrawerWorkflowTab({
  documentStatus,
  timeline,
  workflowLogs,
  isPublicDoc = false,
}: DrawerWorkflowTabProps) {
  return (
    <div className="space-y-4 text-xs">
      {/* Stepper tiến trình luồng */}
      <div className="p-4 bg-surface border border-rule rounded-sm space-y-3">
        <h3 className="text-ink font-semibold text-xs">Tiến trình luồng văn bản:</h3>
        <div className="grid grid-cols-1 sm:grid-cols-5 gap-2">
          {WORKFLOW_STEPS.map((step, idx) => {
            const isPassed =
              (documentStatus === 'SUBMITTED' && idx <= 1) ||
              (documentStatus === 'INITIAL_SIGNED' && idx <= 2) ||
              (documentStatus === 'APPROVED' && idx <= 3) ||
              (documentStatus === 'PUBLISHED' && idx <= 4) ||
              (documentStatus === 'DRAFT' && idx === 0)
            const isCurrent =
              (documentStatus === 'DRAFT' && idx === 0) ||
              (documentStatus === 'SUBMITTED' && idx === 1) ||
              (documentStatus === 'INITIAL_SIGNED' && idx === 2) ||
              (documentStatus === 'APPROVED' && idx === 3) ||
              (documentStatus === 'PUBLISHED' && idx === 4)

            return (
              <div
                key={step.key}
                className={`p-2.5 rounded-sm border text-center transition-colors ${
                  isCurrent
                    ? 'bg-brand/5 border-brand text-brand font-semibold'
                    : isPassed
                    ? 'bg-ok/5 border-ok/30 text-ok'
                    : 'bg-canvas border-rule text-faint'
                }`}
              >
                <div className="text-[11px] font-semibold">{step.label}</div>
                <div className="text-[10px] mt-0.5 text-dim truncate">{step.desc}</div>
              </div>
            )
          })}
        </div>
      </div>

      {/* Dòng thời gian Timeline */}
      <div className="p-4 bg-surface border border-rule rounded-sm space-y-2.5">
        <h3 className="text-ink font-semibold text-xs">Dòng thời gian sự kiện (Timeline):</h3>
        {timeline.length > 0 ? (
          <div className="space-y-2">
            {timeline.map((item, idx) => (
              <div key={item.id ?? idx} className="border-t border-rule pt-2 flex items-start justify-between gap-3 text-xs">
                <div>
                  <div className="text-ink font-medium">
                    {item.action || item.event || item.status || 'Thao tác'}
                  </div>
                  {item.description && <div className="text-dim text-[11px] mt-0.5">{item.description}</div>}
                  {item.actorFullName && <div className="text-faint text-[11px] mt-0.5">Bởi: {item.actorFullName}</div>}
                </div>
                <span className="text-faint font-mono tabular-nums text-[11px] shrink-0">
                  {item.timestamp ? new Date(item.timestamp).toLocaleString('vi-VN') : item.createdDate || '-'}
                </span>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-faint text-xs">Chưa có sự kiện timeline.</p>
        )}
      </div>

      {/* Nhật ký Workflow Logs */}
      {!isPublicDoc && (
        <div className="p-4 bg-surface border border-rule rounded-sm space-y-2.5">
          <h3 className="text-ink font-semibold text-xs">Nhật ký xử lý chi tiết (Workflow Logs):</h3>
          {workflowLogs.length > 0 ? (
            <div className="space-y-1.5">
              {workflowLogs.map((log, idx) => (
                <div key={log.id ?? idx} className="border-t border-rule pt-1.5 flex items-start justify-between gap-3 text-xs">
                  <div>
                    <span className="text-brand font-medium">{log.action || log.event || 'Log'}</span>
                    {log.description && <span className="text-dim ml-2">{log.description}</span>}
                  </div>
                  <span className="text-faint font-mono tabular-nums text-[11px] shrink-0">
                    {log.createdDate || '-'}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-faint text-xs">Chưa có nhật ký workflow.</p>
          )}
        </div>
      )}
    </div>
  )
}

