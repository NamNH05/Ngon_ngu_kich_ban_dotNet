// Các khối hiển thị banner yêu cầu chỉnh sửa, bút phê, sidebar metadata và nhật ký luồng
import type { TimelineItem as EventItem } from '../../api/types'
import AlertBanner from '../common/AlertBanner'

export interface RevisionInfo {
  comment: string
  leadershipInstruction: string
  actor: string
  time: string
}

export interface ApproverItem {
  id?: string | number
  fullName?: string
  username?: string
  name?: string
  [key: string]: unknown
}

export interface IntegrityItem {
  valid?: boolean
  verified?: boolean
  overallStatus?: string
  summaryMessage?: string
  [key: string]: unknown
}

interface RevisionBannerProps {
  revisionInfo: RevisionInfo | null
  documentStatus: string
  canEdit: boolean
  canRecall: boolean
  onEdit: () => void
  onSubmit: () => void
  onRecall: () => void
}

export function DocumentRevisionBanner({
  revisionInfo,
  documentStatus,
  canEdit,
  canRecall,
  onEdit,
  onSubmit,
  onRecall,
}: RevisionBannerProps) {
  if (!revisionInfo) return null

  return (
    <div
      className={`p-4 rounded-sm border ${
        documentStatus === 'REJECTED'
          ? 'bg-bad/5 border-bad/30 text-bad'
          : 'bg-warn/5 border-warn/30 text-warn'
      } space-y-2.5`}
    >
      <div className="flex items-center justify-between flex-wrap gap-2">
        <div className="flex items-center gap-2.5">
          <div
            className={`px-2.5 py-1 rounded-sm flex items-center justify-center font-semibold text-xs ${
              documentStatus === 'REJECTED' ? 'bg-bad/10 text-bad border border-bad/30' : 'bg-warn/10 text-warn border border-warn/30'
            }`}
          >
            {documentStatus === 'REJECTED' ? 'Từ chối' : 'Yêu cầu sửa'}
          </div>
          <div>
            <h2 className="text-xs font-semibold text-ink">
              {documentStatus === 'REJECTED' ? 'Văn bản đã bị từ chối phê duyệt' : 'Yêu cầu chỉnh sửa từ cấp phê duyệt'}
            </h2>
            <p className="text-[11px] text-faint">
              Người gửi yêu cầu: <span className="font-semibold text-ink">{revisionInfo.actor}</span>
              {revisionInfo.time && <span className="tabular-nums"> · {new Date(revisionInfo.time).toLocaleString('vi-VN')}</span>}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {canEdit && (
            <button
              type="button"
              onClick={onEdit}
              className="px-3.5 py-1.5 bg-brand hover:bg-brand-dim text-white text-xs font-semibold rounded-sm cursor-pointer transition-colors flex items-center gap-1.5"
            >
              <span>Chỉnh sửa nội dung</span>
            </button>
          )}
          {canEdit && (
            <button
              type="button"
              onClick={onSubmit}
              className="px-3.5 py-1.5 bg-ok hover:bg-ok-dim text-white text-xs font-semibold rounded-sm cursor-pointer transition-colors"
            >
              <span>Nộp duyệt lại</span>
            </button>
          )}
          {canRecall && (
            <button
              type="button"
              onClick={onRecall}
              className="px-3.5 py-1.5 bg-surface hover:bg-surface-dim border border-rule text-ink text-xs font-semibold rounded-sm cursor-pointer transition-colors"
            >
              <span>Rút về bản nháp</span>
            </button>
          )}
        </div>
      </div>

      {revisionInfo.comment && (
        <div className="p-3 bg-canvas border border-rule rounded-sm text-xs space-y-1">
          <span className="text-[11px] font-semibold text-dim block">
            Chi tiết ý kiến nhận xét / Lý do yêu cầu chỉnh sửa:
          </span>
          <p className="text-ink font-medium leading-relaxed bg-surface p-2.5 rounded-sm border border-rule">
            "{revisionInfo.comment}"
          </p>
        </div>
      )}

      {revisionInfo.leadershipInstruction && (
        <div className="p-2.5 bg-brand/5 border border-brand/30 rounded-sm text-xs space-y-1">
          <span className="text-[11px] font-semibold text-brand block">Bút phê chỉ đạo:</span>
          <p className="text-ink leading-relaxed">{revisionInfo.leadershipInstruction}</p>
        </div>
      )}

      {documentStatus === 'NEEDS_REVISION' && (
        <AlertBanner variant="warn" title="Hướng dẫn đóng băng tệp">
          Khi văn bản bị yêu cầu chỉnh sửa, hệ thống backend đã tự động hủy cờ chính thức của tệp PDF cũ. Bạn cần <strong>tải lên tệp PDF sửa đổi mới</strong> ở mục Tệp đính kèm bên dưới (sẽ được tự động đặt làm tệp chính) trước khi có thể bấm <strong>Trình duyệt</strong> lại.
        </AlertBanner>
      )}

      {documentStatus === 'REJECTED' && (
        <AlertBanner variant="bad" title="Kết thúc chu trình văn bản">
          Văn bản đã bị Lãnh đạo từ chối phê duyệt vĩnh viễn và không thể sửa đổi hoặc gửi duyệt lại. Để tiếp tục đề xuất, vui lòng tạo một dự thảo văn bản mới.
        </AlertBanner>
      )}
    </div>
  )
}

interface LeaderInstructionBannerProps {
  leaderInstructionItem?: EventItem
}

export function LeaderInstructionBanner({ leaderInstructionItem }: LeaderInstructionBannerProps) {
  if (!leaderInstructionItem) return null

  return (
    <div className="p-4 rounded-sm border bg-brand/5 border-brand/30 text-ink space-y-2">
      <div className="flex items-center gap-2 text-brand font-semibold text-xs">
        <span className="font-semibold">Bút phê chỉ đạo của Lãnh đạo</span>
        {leaderInstructionItem.actorFullName ? (
          <span className="text-dim font-normal">({String(leaderInstructionItem.actorFullName)})</span>
        ) : null}
        {leaderInstructionItem.createdDate ? (
          <span className="text-[11px] text-faint ml-auto font-normal font-mono tabular-nums">
            {new Date(String(leaderInstructionItem.createdDate)).toLocaleString('vi-VN')}
          </span>
        ) : null}
      </div>
      <p className="text-ink text-xs leading-relaxed bg-canvas p-3 rounded-sm border border-rule">
        "{String(leaderInstructionItem.leadershipInstruction || leaderInstructionItem.comment || '')}"
      </p>
    </div>
  )
}

interface DocumentSidebarSectionProps {
  approvers: ApproverItem[]
  integrity: IntegrityItem | null
  timeline: EventItem[]
  documentStatus: string
  isPublicDoc: boolean
  onVerifySignature?: () => void
}

export function DocumentSidebarSection({
  approvers,
  integrity,
  timeline,
  documentStatus,
  isPublicDoc,
  onVerifySignature,
}: DocumentSidebarSectionProps) {
  return (
    <aside className="space-y-4">
      {!isPublicDoc && (
        <section className="bg-surface border border-rule rounded-sm p-4">
          <h2 className="text-ink text-sm font-semibold mb-3">Người có thể xử lý</h2>
          {approvers.length ? (
            approvers.map((approver, index) => (
              <div key={approver.id ?? index} className="border-t border-rule py-2 text-xs text-dim">
                {approver.fullName ?? approver.username ?? approver.name ?? '-'}
              </div>
            ))
          ) : (
            <p className="text-faint text-xs">Chưa có dữ liệu.</p>
          )}
        </section>
      )}

      <section className="bg-surface border border-rule rounded-sm p-4">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-ink text-sm font-semibold">Toàn vẹn văn bản</h2>
          {documentStatus === 'PUBLISHED' && onVerifySignature && (
            <button
              type="button"
              onClick={onVerifySignature}
              className="text-brand text-[11px] font-medium hover:underline cursor-pointer"
            >
              Kiểm định chữ ký
            </button>
          )}
        </div>
        {integrity?.valid === false ? (
          <AlertBanner variant="bad">
            Cảnh báo: Tệp tin đã bị can thiệp hoặc chỉnh sửa trái phép! (Sai lệch mã băm SHA-256)
          </AlertBanner>
        ) : integrity?.overallStatus === 'WARNING' ? (
          <AlertBanner variant="warn">
            Cảnh báo chữ ký: Cần đối soát chứng thư hoặc danh sách thu hồi CRL.
          </AlertBanner>
        ) : (
          <p className={integrity?.valid || integrity?.verified ? 'text-ok text-xs font-medium flex items-center gap-1.5' : 'text-warn text-xs'}>
            {integrity?.valid || integrity?.verified ? (
              <>
                <svg className="w-3.5 h-3.5 text-ok shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                </svg>
                <span>Đã xác minh hợp lệ (7 tiêu chí DevSecOps)</span>
              </>
            ) : (
              'Chưa xác minh hợp lệ'
            )}
          </p>
        )}
      </section>

      <section className="bg-surface border border-rule rounded-sm p-4">
        <h2 className="text-ink text-sm font-semibold mb-3">Timeline</h2>
        {timeline.slice(0, 5).map((event, index) => (
          <div key={event.id ?? index} className="border-t border-rule py-2 text-xs text-dim">
            {String(event.action ?? event.status ?? event.description ?? '-')}
          </div>
        ))}
      </section>
    </aside>
  )
}

interface DocumentWorkflowLogsProps {
  workflowLogs: EventItem[]
  isPublicDoc: boolean
}

export function DocumentWorkflowLogs({ workflowLogs, isPublicDoc }: DocumentWorkflowLogsProps) {
  if (isPublicDoc) return null

  return (
    <section className="bg-canvas border border-rule rounded-sm p-4">
      <h2 className="text-ink text-sm font-semibold mb-2">Nhật ký workflow</h2>
      {workflowLogs.slice(0, 8).map((log, index) => (
        <div key={log.id ?? index} className="border-t border-rule py-2 text-xs text-dim">
          {log.action ?? log.event ?? log.description ?? '-'}
        </div>
      ))}
    </section>
  )
}

