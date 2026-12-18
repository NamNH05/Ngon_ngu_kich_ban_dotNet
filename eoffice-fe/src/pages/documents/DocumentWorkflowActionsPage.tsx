// Trang theo dõi tiến trình 6 bước và nhật ký bút phê luồng duyệt văn bản
import { useEffect, useState, useCallback } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import { ROUTES } from '../../constants/routes'
import documentsApi from '../../api/documents.api'
import type { TimelineItem } from '../../api/types'
import { emitDocumentChange } from '../../utils/documentEvents'
import { getAvailableDocumentActions, getDocumentStatus, DOCUMENT_STATUS_LABELS } from '../../constants/documentStatuses'
import RecallApprovalModal from '../../components/documents/RecallApprovalModal'
import RevokeDocumentModal from '../../components/documents/RevokeDocumentModal'
import StatusBadge, { type StatusBadgeVariant } from '../../components/common/StatusBadge'
import AlertBanner from '../../components/common/AlertBanner'
import { usePermissions } from '../../hooks/usePermissions'

type DocumentDetails = {
  id?: number | string
  status?: string
  currentVersion?: number
  title?: string
  summary?: string
  draftCode?: string
  officialNumber?: string
  documentTypeName?: string
  securityLevel?: string
  urgencyLevel?: string
  issuingOrgName?: string
  createdByName?: string
  createdDate?: string
  signatureHash?: string
  certificateSerial?: string
  attachments?: {
    id: string | number
    originalFileName?: string
    fileExtension?: string
    isMainDocument?: boolean
    fileSizeBytes?: number
  }[]
}

const WORKFLOW_STEPS = [
  { key: 'DRAFT', label: 'Dự thảo', desc: 'Soạn thảo & đính kèm tệp' },
  { key: 'IN_REVIEW', label: 'Thẩm định', desc: 'Kiểm tra thể thức & ký nháy' },
  { key: 'PENDING_APPROVAL', label: 'Chờ phê duyệt', desc: 'Lãnh đạo xem xét & bút phê' },
  { key: 'APPROVED', label: 'Đã phê duyệt', desc: 'Lãnh đạo duyệt nội dung' },
  { key: 'ISSUED', label: 'Đã cấp số', desc: 'Văn thư cấp số từ sổ' },
  { key: 'PUBLISHED', label: 'Đã ban hành', desc: 'Ký số PKI & niêm phong DocMDP' },
] as const

export default function DocumentWorkflowActionsPage() {
  const { id = '' } = useParams()
  const navigate = useNavigate()
  const permissions = usePermissions()
  const [details, setDetails] = useState<DocumentDetails | null>(null)
  const [timeline, setTimeline] = useState<TimelineItem[]>([])
  const [workflowLogs, setWorkflowLogs] = useState<TimelineItem[]>([])
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  const [showRecallModal, setShowRecallModal] = useState(false)
  const [showRevokeModal, setShowRevokeModal] = useState(false)

  const loadData = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const [detailRes, timelineRes, logsRes] = await Promise.allSettled([
        documentsApi.details(id),
        documentsApi.timeline(id),
        documentsApi.workflowLogs(id),
      ])

      if (detailRes.status === 'fulfilled') {
        const raw = detailRes.value as unknown as Record<string, unknown> | null | undefined
        const doc = (raw?.document || raw) as Record<string, unknown> | null | undefined
        if (!doc) {
          setError('Không tìm thấy thông tin văn bản.')
          return
        }
        setDetails({
          ...(doc as DocumentDetails),
          attachments: (raw?.attachments || doc?.attachments || []) as DocumentDetails['attachments'],
        })
      } else {
        const status = (detailRes.reason as { response?: { status?: number } })?.response?.status
        if (status === 403) {
          setError('Bạn không có quyền truy cập thông tin văn bản này.')
        } else {
          setError('Không thể tải thông tin văn bản. Vui lòng kiểm tra lại ID.')
        }
        return
      }

      if (timelineRes.status === 'fulfilled') {
        const val = timelineRes.value as { content?: TimelineItem[]; items?: TimelineItem[] } | TimelineItem[] | undefined
        setTimeline(Array.isArray(val) ? val : val?.content ?? val?.items ?? [])
      }

      if (logsRes.status === 'fulfilled') {
        const val = logsRes.value as unknown as { content?: TimelineItem[]; items?: TimelineItem[] } | TimelineItem[] | undefined
        setWorkflowLogs(Array.isArray(val) ? val : val?.content ?? val?.items ?? [])
      }
    } catch {
      setError('Đã xảy ra lỗi khi tải dữ liệu tiến trình văn bản.')
    } finally {
      setLoading(false)
    }
  }, [id])

  useEffect(() => {
    void loadData()
  }, [loadData])

  const currentStatus = getDocumentStatus(details ?? {})
  const availableActions = new Set(getAvailableDocumentActions(currentStatus))
  const canRecall = availableActions.has('recall')

  // Calculate current progress step in WORKFLOW_STEPS
  const stepStatus = (() => {
    const rawStatus = String(details?.status || currentStatus || '').toUpperCase()
    if (rawStatus === 'DRAFT') return 'DRAFT'
    if (rawStatus === 'IN_REVIEW' || rawStatus === 'SUBMITTED' || rawStatus === 'PENDING_REVIEW' || rawStatus === 'WAITING_APPROVAL') {
      return details?.signatureHash ? 'PENDING_APPROVAL' : 'IN_REVIEW'
    }
    if (rawStatus === 'INITIAL_SIGNED') return 'PENDING_APPROVAL'
    if (rawStatus === 'PENDING_APPROVAL' || rawStatus === 'LEADER_REVIEW') return 'PENDING_APPROVAL'
    if (rawStatus === 'PENDING_SIGN' || rawStatus === 'APPROVED') return 'APPROVED'
    if (rawStatus === 'ISSUED') return 'ISSUED'
    if (rawStatus === 'PUBLISHED') return 'PUBLISHED'
    return 'DRAFT'
  })()

  const currentStepIndex = WORKFLOW_STEPS.findIndex((s) => s.key === stepStatus)
  const effectiveStepIndex = currentStepIndex >= 0 ? currentStepIndex : (currentStatus === 'PUBLISHED' ? 5 : 0)

  // Merge and sort all events (timeline + logs) chronologically
  const allHistory: TimelineItem[] = [...timeline, ...workflowLogs]
    .filter((v, i, a) => a.findIndex((t) => (t.id && t.id === v.id) || (t.timestamp === v.timestamp && t.action === v.action)) === i)
    .sort((a, b) => {
      const timeA = new Date(a.createdDate || a.timestamp || a.performedAt || 0).getTime()
      const timeB = new Date(b.createdDate || b.timestamp || b.performedAt || 0).getTime()
      return timeB - timeA
    })

  // Ánh xạ trạng thái văn bản sang biến thể màu của StatusBadge
  const getWorkflowStatusVariant = (status: string): StatusBadgeVariant => {
    if (status === 'APPROVED' || status === 'ISSUED' || status === 'PUBLISHED') return 'ok'
    if (status === 'NEEDS_REVISION' || status === 'PENDING_APPROVAL' || status === 'PENDING_SIGN') return 'warn'
    if (status === 'REJECTED' || status === 'REVOKED') return 'bad'
    if (status === 'IN_REVIEW' || status === 'SUBMITTED' || status === 'INITIAL_SIGNED') return 'accent'
    return 'neutral'
  }

  return (
    <div className="p-6 space-y-6 max-w-5xl mx-auto">
      {/* Header Bar */}
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <button
            type="button"
            onClick={() => navigate(-1)}
            className="text-dim hover:text-ink text-xs inline-flex items-center gap-1.5 mb-2 cursor-pointer font-medium transition-colors"
          >
            Quay lại
          </button>
          <div className="flex items-center gap-2.5 flex-wrap">
            <h1 className="font-display font-bold text-ink text-xl">Tiến trình &amp; Nhật ký luồng duyệt</h1>
            {details?.draftCode && (
              <span className="font-mono tabular-nums text-xs bg-surface border border-rule px-2 py-0.5 rounded-sm text-faint">
                {details.draftCode}
              </span>
            )}
            {details?.officialNumber && (
              <span className="font-mono tabular-nums text-xs bg-ok/5 border border-ok/30 px-2.5 py-0.5 rounded-sm text-ok font-semibold">
                Số: {details.officialNumber}
              </span>
            )}
          </div>
          <p className="text-dim text-xs mt-1">
            Theo dõi từng bước của văn bản qua chu trình phê duyệt, xem ý kiến bút phê chỉ đạo và lịch sử xử lý.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Link
            to={`/documents/${id}`}
            className="px-3.5 py-2 bg-surface border border-rule rounded-sm text-ink text-xs font-medium hover:border-brand transition-colors flex items-center gap-1.5"
          >
            <svg className="w-4 h-4 text-dim" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
              <path strokeLinecap="round" strokeLinejoin="round" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
            </svg>
            Xem hồ sơ chi tiết
          </Link>
          <button
            type="button"
            onClick={() => void loadData()}
            className="px-3 py-2 bg-surface border border-rule rounded-sm text-dim hover:text-ink text-xs transition-colors cursor-pointer"
            title="Làm mới tiến trình"
          >
            Làm mới
          </button>
        </div>
      </div>

      {message && (
        <AlertBanner variant="ok" onClose={() => setMessage('')}>
          {message}
        </AlertBanner>
      )}
      {error && (
        <AlertBanner variant="bad" onClose={() => setError('')}>
          {error}
        </AlertBanner>
      )}

      {loading ? (
        <div className="bg-canvas border border-rule rounded-sm p-12 text-center text-faint text-xs">
          Đang tải dữ liệu tiến trình văn bản #{id}...
        </div>
      ) : (
        <>
          {/* Thẻ tóm tắt văn bản và tiến trình 6 bước */}
          <section className="bg-canvas border border-rule rounded-sm p-5 space-y-4">
            <div className="flex items-start justify-between gap-4 flex-wrap">
              <div className="space-y-1">
                <span className="text-[11px] font-medium text-dim">Tiêu đề văn bản:</span>
                <h2 className="text-ink font-semibold text-base leading-snug">{details?.title ?? `Văn bản #${id}`}</h2>
                {details?.summary && (
                  <p className="text-dim text-xs leading-relaxed pt-1">{details.summary}</p>
                )}
              </div>
              <div className="text-right shrink-0">
                <span className="text-[11px] font-medium text-dim block mb-1">Trạng thái hiện tại:</span>
                <StatusBadge variant={getWorkflowStatusVariant(currentStatus)}>
                  {DOCUMENT_STATUS_LABELS[currentStatus] || currentStatus}
                </StatusBadge>
              </div>
            </div>

            {/* Stepper 6 bước */}
            <div className="pt-4 border-t border-rule">
              <div className="text-xs font-semibold text-dim mb-3">
                Tiến trình xử lý quy chuẩn (6 bước):
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
                {WORKFLOW_STEPS.map((step, idx) => {
                  const isDone = idx < effectiveStepIndex
                  const isCurrent = idx === effectiveStepIndex
                  return (
                    <div
                      key={step.key}
                      className={`p-3 rounded-sm border transition-colors ${
                        isCurrent
                          ? 'bg-brand/5 border-brand'
                          : isDone
                          ? 'bg-surface border-ok/40'
                          : 'bg-surface border-rule'
                      }`}
                    >
                      <div className="flex items-center justify-between mb-1.5">
                        <span className={`text-[10px] font-bold font-mono tabular-nums px-1.5 py-0.5 rounded-sm ${
                          isCurrent ? 'bg-brand text-white' : isDone ? 'bg-ok/10 text-ok' : 'bg-surface-dim text-faint'
                        }`}>
                          Bước {idx + 1}
                        </span>
                        {isDone && <span className="text-ok text-[10px] font-semibold">Hoàn tất</span>}
                        {isCurrent && <span className="text-brand text-[10px] font-semibold">Hiện tại</span>}
                      </div>
                      <div className={`text-xs font-semibold ${isCurrent ? 'text-brand' : isDone ? 'text-ink' : 'text-faint'}`}>
                        {step.label}
                      </div>
                      <div className="text-[10px] text-faint leading-tight mt-0.5 line-clamp-2">
                        {step.desc}
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          </section>

          {/* Điều hướng tác vụ theo vai trò */}
          <section className="bg-canvas border border-rule rounded-sm p-5 space-y-4">
            <h3 className="font-display font-semibold text-ink text-sm flex items-center gap-2">
              <svg className="w-4 h-4 text-brand" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M13 10V3L4 14h7v7l9-11h-7z" />
              </svg>
              Điều hướng tác vụ theo vai trò
            </h3>

            {['SUBMITTED', 'IN_REVIEW', 'PENDING_REVIEW', 'WAITING_APPROVAL'].includes(currentStatus) && (
              <div className="p-4 rounded-sm bg-brand/5 border border-brand/30 flex items-center justify-between gap-4 flex-wrap">
                <div className="space-y-1">
                  <div className="text-xs font-semibold text-ink flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-brand" />
                    Đang thẩm định &amp; chờ Ký nháy thể thức
                  </div>
                  <p className="text-dim text-xs leading-relaxed max-w-xl">
                    Văn bản đã được tác giả gửi trình duyệt. Cán bộ thẩm định thể thức hoặc Trưởng phòng chuyên môn sẽ kiểm tra hồ sơ và thực hiện ký nháy xác thực PDF.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  {canRecall && (
                    <button
                      type="button"
                      onClick={() => setShowRecallModal(true)}
                      className="px-3.5 py-2 bg-surface hover:bg-bad/5 text-bad border border-bad/30 rounded-sm text-xs font-medium transition-colors cursor-pointer"
                    >
                      Thu hồi trình duyệt
                    </button>
                  )}
                  <Link
                    to={ROUTES.kyNhay}
                    className="px-4 py-2 bg-brand hover:bg-brand-dim text-white text-xs font-semibold rounded-sm transition-colors inline-flex items-center gap-1.5"
                  >
                    Mở bàn Ký nháy thể thức
                  </Link>
                </div>
              </div>
            )}

            {['PENDING_APPROVAL', 'INITIAL_SIGNED', 'LEADER_REVIEW'].includes(currentStatus) && (
              <div className="p-4 rounded-sm bg-ok/5 border border-ok/30 flex items-center justify-between gap-4 flex-wrap">
                <div className="space-y-1">
                  <div className="text-xs font-semibold text-ink flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-ok" />
                    Đang chờ Lãnh đạo Phê duyệt nội dung
                  </div>
                  <p className="text-dim text-xs leading-relaxed max-w-xl">
                    Văn bản đã hoàn tất ký nháy thể thức và đang chờ Ban Giám hiệu / Lãnh đạo xem xét phê duyệt hoặc ghi bút phê chỉ đạo.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  {canRecall && (
                    <button
                      type="button"
                      onClick={() => setShowRecallModal(true)}
                      className="px-3.5 py-2 bg-surface hover:bg-bad/5 text-bad border border-bad/30 rounded-sm text-xs font-medium transition-colors cursor-pointer"
                    >
                      Thu hồi yêu cầu
                    </button>
                  )}
                  <Link
                    to={ROUTES.duyet}
                    className="px-4 py-2 bg-ok hover:bg-ok-dim text-white text-xs font-semibold rounded-sm transition-colors inline-flex items-center gap-1.5"
                  >
                    Mở bàn Phê duyệt văn bản
                  </Link>
                </div>
              </div>
            )}

            {['APPROVED', 'PENDING_SIGN', 'ISSUED'].includes(currentStatus) && permissions.canPublishDocument && (
              <div className="p-4 rounded-sm bg-brand/5 border border-brand/30 flex items-center justify-between gap-4 flex-wrap">
                <div className="space-y-1">
                  <div className="text-xs font-semibold text-ink flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-brand" />
                    Chờ Ký số điện tử &amp; Ban hành chính thức
                  </div>
                  <p className="text-dim text-xs leading-relaxed max-w-xl">
                    Văn bản đã được lãnh đạo phê duyệt. Tại bàn <strong>Ký số &amp; Ban hành</strong>, người có thẩm quyền sẽ ký số điện tử PKI, hệ thống tự động cấp số hiệu từ Sổ văn bản và niêm phong phát hành.
                  </p>
                </div>
                <Link
                  to={ROUTES.phatHanh}
                  className="px-4 py-2 bg-brand hover:bg-brand-dim text-white text-xs font-semibold rounded-sm transition-colors inline-flex items-center gap-1.5"
                >
                  Mở bàn Cấp số &amp; Ban hành
                </Link>
              </div>
            )}

            {currentStatus === 'PUBLISHED' && (
              <div className="p-4 rounded-sm bg-ok/5 border border-ok/30 flex items-center justify-between gap-4 flex-wrap">
                <div className="space-y-1">
                  <div className="text-xs font-semibold text-ok flex items-center gap-2">
                    Đã ban hành và lưu hành chính thức
                  </div>
                  <p className="text-dim text-xs leading-relaxed max-w-xl">
                    Văn bản đã được niêm phong ký số hợp lệ và lưu vào kho lưu trữ số. Văn bản có hiệu lực thi hành và sẵn sàng tra cứu công khai nội bộ.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  {(permissions.canApproveDocument || permissions.canManageSystem) && (
                    <button
                      type="button"
                      onClick={() => setShowRevokeModal(true)}
                      className="px-3.5 py-2 bg-bad/5 hover:bg-bad/10 text-bad border border-bad/30 rounded-sm text-xs font-medium transition-colors cursor-pointer flex items-center gap-1.5"
                    >
                      <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M18.364 18.364A9 9 0 005.636 5.636m12.728 12.728A9 9 0 015.636 5.636m12.728 12.728L5.636 5.636" />
                      </svg>
                      Thu hồi văn bản
                    </button>
                  )}
                  <Link
                    to={ROUTES.traCuu}
                    className="px-4 py-2 bg-brand hover:bg-brand-dim text-white text-xs font-semibold rounded-sm transition-colors inline-flex items-center gap-1.5"
                  >
                    Tra cứu văn bản
                  </Link>
                </div>
              </div>
            )}

            {currentStatus === 'REVOKED' && (
              <div className="p-4 rounded-sm bg-bad/5 border border-bad/30 flex items-center justify-between gap-4 flex-wrap">
                <div className="space-y-1">
                  <div className="text-xs font-semibold text-bad flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-bad" />
                    Văn bản đã bị thu hồi (REVOKED)
                  </div>
                  <p className="text-dim text-xs leading-relaxed max-w-xl">
                    Văn bản này đã bị thu hồi và chấm dứt hiệu lực thi hành theo quyết định của cấp có thẩm quyền.
                  </p>
                </div>
                <Link
                  to={ROUTES.traCuu}
                  className="px-4 py-2 bg-surface hover:bg-surface-dim border border-rule text-ink text-xs font-semibold rounded-sm transition-colors inline-flex items-center gap-1.5"
                >
                  Tra cứu văn bản khác
                </Link>
              </div>
            )}

            {currentStatus === 'NEEDS_REVISION' && (() => {
              const latestRevision = allHistory.find(
                (h) => h.action === 'REQUEST_REVISION' || h.toStatus === 'NEEDS_REVISION'
              )
              return (
                <div className="p-4 rounded-sm bg-warn/5 border border-warn/30 space-y-3">
                  <div className="flex items-center justify-between gap-4 flex-wrap">
                    <div className="space-y-1">
                      <div className="text-xs font-semibold text-warn flex items-center gap-2">
                        <span className="w-2 h-2 rounded-full bg-warn" />
                        Yêu cầu chỉnh sửa hoàn thiện hồ sơ (NEEDS_REVISION)
                      </div>
                      <p className="text-dim text-xs leading-relaxed max-w-xl">
                        Văn bản đã được cấp thẩm định / Lãnh đạo trả về để tiếp thu, bổ sung theo ý kiến chỉ đạo. Tác giả cần cập nhật nội dung và tải lên tệp PDF sửa đổi mới trước khi gửi duyệt lại.
                      </p>
                    </div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <Link
                        to={`/documents/${id}`}
                        className="px-4 py-2 bg-warn hover:bg-warn/90 text-white text-xs font-semibold rounded-sm transition-colors inline-flex items-center gap-1.5 shrink-0"
                      >
                        Tiếp thu &amp; Cập nhật tệp mới
                      </Link>
                      {canRecall && (
                        <button
                          type="button"
                          onClick={() => setShowRecallModal(true)}
                          className="px-4 py-2 bg-surface hover:bg-surface-dim border border-rule text-ink text-xs font-semibold rounded-sm transition-colors inline-flex items-center gap-1.5 shrink-0"
                        >
                          Rút về dự thảo
                        </button>
                      )}
                    </div>
                  </div>
                  {latestRevision?.comment && (
                    <div className="p-3 rounded-sm bg-canvas border border-rule text-xs space-y-1">
                      <span className="text-[11px] font-semibold text-warn block">
                        Ý kiến chỉ đạo / Nhận xét yêu cầu sửa:
                      </span>
                      <p className="text-ink font-medium whitespace-pre-wrap">{latestRevision.comment}</p>
                      <div className="text-[11px] text-dim pt-0.5 tabular-nums">
                        Người yêu cầu: <strong>{latestRevision.actorName || latestRevision.performedBy || latestRevision.userName || 'Người duyệt'}</strong>
                        {latestRevision.createdDate || latestRevision.timestamp ? ` • ${new Date(latestRevision.createdDate || latestRevision.timestamp || '').toLocaleString('vi-VN')}` : ''}
                      </div>
                    </div>
                  )}
                  <AlertBanner variant="warn">
                    Lưu ý: Tệp PDF cũ đã được tự động gỡ cờ chính thức. Tại trang Chi tiết, hãy tải lên tệp PDF bản sửa đổi mới nhất trước khi nhấn Trình duyệt lại.
                  </AlertBanner>
                </div>
              )
            })()}

            {currentStatus === 'DRAFT' && (
              <div className="p-4 rounded-sm bg-surface border border-rule flex items-center justify-between gap-4 flex-wrap">
                <div className="space-y-1">
                  <div className="text-xs font-semibold text-ink flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-brand" />
                    Văn bản đang ở trạng thái Dự thảo (DRAFT)
                  </div>
                  <p className="text-dim text-xs leading-relaxed max-w-xl">
                    Tác giả có thể cập nhật nội dung, kiểm tra tệp PDF đính kèm và chọn cán bộ thẩm định để gửi trình duyệt.
                  </p>
                </div>
                <Link
                  to={`/documents/${id}`}
                  className="px-4 py-2 bg-brand hover:bg-brand-dim text-white text-xs font-semibold rounded-sm transition-colors inline-flex items-center gap-1.5"
                >
                  Hoàn thiện &amp; Gửi duyệt
                </Link>
              </div>
            )}

            {currentStatus === 'REJECTED' && (() => {
              const latestReject = allHistory.find(
                (h) => h.action === 'REJECT' || h.toStatus === 'REJECTED'
              )
              return (
                <div className="p-4 rounded-sm bg-bad/5 border border-bad/30 space-y-2.5">
                  <div className="flex items-center justify-between gap-4 flex-wrap">
                    <div className="space-y-1">
                      <div className="text-xs font-semibold text-bad flex items-center gap-2">
                        <span className="w-2 h-2 rounded-full bg-bad" />
                        Văn bản đã bị từ chối phê duyệt (REJECTED)
                      </div>
                      <p className="text-dim text-xs leading-relaxed max-w-xl">
                        Lãnh đạo đã từ chối dự thảo này. Theo quy trình luồng văn bản, tác giả có thể xem xét lý do bên dưới để bổ sung hồ sơ, gửi trình duyệt lại hoặc rút về trạng thái Dự thảo (DRAFT).
                      </p>
                    </div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <Link
                        to={`/documents/${id}`}
                        className="px-4 py-2 bg-brand hover:bg-brand-dim text-white text-xs font-semibold rounded-sm transition-colors inline-flex items-center gap-1.5 shrink-0"
                      >
                        Bổ sung &amp; Trình duyệt lại
                      </Link>
                      {canRecall && (
                        <button
                          type="button"
                          onClick={() => setShowRecallModal(true)}
                          className="px-4 py-2 bg-surface hover:bg-surface-dim border border-rule text-ink text-xs font-semibold rounded-sm transition-colors inline-flex items-center gap-1.5 shrink-0"
                        >
                          Rút về dự thảo
                        </button>
                      )}
                    </div>
                  </div>
                  {latestReject?.comment && (
                    <div className="p-3 rounded-sm bg-canvas border border-bad/30 text-xs space-y-1">
                      <span className="text-[11px] font-semibold text-bad block">
                        Lý do từ chối phê duyệt:
                      </span>
                      <p className="text-ink font-medium whitespace-pre-wrap">{latestReject.comment}</p>
                      <div className="text-[11px] text-dim pt-0.5 tabular-nums">
                        Người từ chối: <strong>{latestReject.actorName || latestReject.performedBy || latestReject.userName || 'Lãnh đạo'}</strong>
                        {latestReject.createdDate || latestReject.timestamp ? ` • ${new Date(latestReject.createdDate || latestReject.timestamp || '').toLocaleString('vi-VN')}` : ''}
                      </div>
                    </div>
                  )}
                </div>
              )
            })()}
          </section>

          {/* Lịch sử bút phê & Nhật ký luồng duyệt */}
          <section className="bg-canvas border border-rule rounded-sm p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-rule pb-3">
              <div>
                <h3 className="font-display font-semibold text-ink text-sm">
                  Lịch sử bút phê &amp; Nhật ký luồng duyệt
                </h3>
                <p className="text-dim text-xs mt-0.5">
                  Ghi nhận đầy đủ từng mốc thời gian, người thực hiện, trạng thái và ý kiến chỉ đạo
                </p>
              </div>
              <span className="text-xs font-mono tabular-nums text-faint bg-surface border border-rule px-2 py-0.5 rounded-sm">
                {allHistory.length} sự kiện
              </span>
            </div>

            {allHistory.length === 0 ? (
              <div className="py-8 text-center text-faint text-xs">
                Chưa có nhật ký hoạt động nào được ghi nhận cho văn bản này.
              </div>
            ) : (
              <div className="relative pl-6 space-y-6 before:content-[''] before:absolute before:left-2 before:top-2 before:bottom-2 before:w-0.5 before:bg-rule">
                {allHistory.map((item, index) => {
                  const eventTitle = item.action || item.event || item.description || 'Cập nhật tiến trình'
                  const actor = item.actorName || item.performedBy || item.userName || 'Hệ thống'
                  const time = item.createdDate || item.timestamp || item.performedAt
                  const timeStr = time ? new Date(time).toLocaleString('vi-VN') : 'Mới đây'

                  return (
                    <div key={item.id ?? index} className="relative space-y-2">
                      {/* Điểm mốc trên dòng thời gian */}
                      <div className="absolute -left-6 top-1 w-3 h-3 rounded-full bg-brand border-2 border-canvas" />

                      <div className="flex items-center justify-between gap-2 flex-wrap">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-semibold text-ink">{eventTitle}</span>
                          {(item.fromStatus || item.toStatus) && (
                            <span className="text-[11px] font-mono bg-surface border border-rule px-1.5 py-0.5 rounded-sm text-faint">
                              {item.fromStatus ? `${DOCUMENT_STATUS_LABELS[item.fromStatus] || item.fromStatus} - ` : ''}
                              {item.toStatus ? (DOCUMENT_STATUS_LABELS[item.toStatus] || item.toStatus) : ''}
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] text-faint flex items-center gap-1.5">
                          <span>{actor}</span>
                          <span>·</span>
                          <span className="font-mono tabular-nums">{timeStr}</span>
                        </div>
                      </div>

                      {/* Ý kiến / Bút phê */}
                      {item.comment && (
                        <div className="p-3 rounded-sm bg-surface border border-rule text-xs text-dim space-y-1">
                          <span className="text-[11px] font-semibold text-dim block">Ý kiến / Bút phê:</span>
                          <p className="text-ink leading-relaxed">"{item.comment}"</p>
                        </div>
                      )}

                      {/* Chỉ đạo của Lãnh đạo */}
                      {item.leadershipInstruction && (
                        <div className="p-3 rounded-sm bg-brand/5 border border-brand/30 text-xs text-ink space-y-1">
                          <span className="text-[11px] font-semibold text-brand flex items-center gap-1">
                            <svg className="w-3.5 h-3.5 text-brand" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                              <path strokeLinecap="round" strokeLinejoin="round" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
                            </svg>
                            Chỉ đạo của Lãnh đạo:
                          </span>
                          <p className="font-medium leading-relaxed">{item.leadershipInstruction}</p>
                        </div>
                      )}
                    </div>
                  )
                })}
              </div>
            )}
          </section>

          {/* Tệp hồ sơ đính kèm */}
          {details?.attachments && details.attachments.length > 0 && (
            <section className="bg-canvas border border-rule rounded-sm p-5 space-y-3">
              <h3 className="font-display font-semibold text-ink text-sm">
                Tệp hồ sơ đính kèm ({details.attachments.length})
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {details.attachments.map((att) => (
                  <div key={att.id} className="p-3 rounded-sm bg-surface border border-rule flex items-center justify-between gap-3 text-xs">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-8 h-8 rounded-sm bg-brand/5 border border-brand/30 text-brand flex items-center justify-center font-bold text-xs shrink-0">
                        {(att.fileExtension || 'PDF').toUpperCase()}
                      </div>
                      <div className="min-w-0">
                        <div className="font-medium text-ink truncate">{att.originalFileName || `Tệp #${att.id}`}</div>
                        <div className="text-[11px] text-faint">
                          {att.isMainDocument ? 'Văn bản chính' : 'Tài liệu kèm theo'}
                        </div>
                      </div>
                    </div>
                    <Link
                      to={`/documents/${id}`}
                      className="text-brand hover:underline text-xs font-medium shrink-0"
                    >
                      Xem tệp
                    </Link>
                  </div>
                ))}
              </div>
            </section>
          )}
        </>
      )}

      {/* Recall Modal for Authors */}
      {showRecallModal && (
        <RecallApprovalModal
          documentId={id}
          documentTitle={details?.title ?? `Văn bản #${id}`}
          onClose={() => setShowRecallModal(false)}
          onSuccess={(successMessage) => {
            setShowRecallModal(false)
            setMessage(successMessage)
            void loadData()
            emitDocumentChange()
          }}
        />
      )}

      {/* Revoke Modal for Leaders/Admins */}
      {showRevokeModal && (
        <RevokeDocumentModal
          documentId={id}
          documentTitle={details?.title ?? `Văn bản #${id}`}
          officialNumber={details?.officialNumber}
          onClose={() => setShowRevokeModal(false)}
          onSuccess={(successMessage) => {
            setShowRevokeModal(false)
            setMessage(successMessage)
            void loadData()
            emitDocumentChange()
          }}
        />
      )}
    </div>
  )
}
