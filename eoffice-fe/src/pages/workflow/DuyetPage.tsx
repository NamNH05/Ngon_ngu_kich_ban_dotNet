// Trang hàng đợi thẩm định, phê duyệt và cấp số phát hành văn bản
import { useCallback, useEffect, useState } from 'react'
import documentsApi from '../../api/documents.api'
import documentBooksApi from '../../api/documentBooks.api'
import orgNodesApi from '../../api/orgNodes.api'
import type { DocumentItem, OrgNode } from '../../api/types'
import { DOCUMENT_CHANGE_EVENT } from '../../utils/documentEvents'
import { DOCUMENT_STATUS_LABELS, getDocumentStatus } from '../../constants/documentStatuses'
import DocumentDetailDrawer from '../../components/documents/DocumentDetailDrawer'
import PaginationControls from '../../components/common/PaginationControls'
import WorkflowActionModal from '../../components/workflow/WorkflowActionModal'
import StatusBadge, { type StatusBadgeVariant } from '../../components/common/StatusBadge'
import AlertBanner from '../../components/common/AlertBanner'
import { toast } from '../../components/common/toast'
import { usePermissions } from '../../hooks/usePermissions'
import { DEFAULT_COMPLETE_ORG_NODES } from '../../utils/orgNodes'

const QUEUE_PAGE_SIZE = 100

export interface DuyetPageProps {
  mode?: 'initial_sign' | 'approve' | 'sign' | 'publish'
}

interface WorkflowDoc extends DocumentItem {
  files?: string[]
  unit?: string
  author?: string
  pages?: number
  priority?: string
  urgencyLevelCd?: string
  issuingOrgId?: number
  orgNodeId?: number
  isOverdue?: boolean
  pendingDays?: number
  documentTypeId?: number
  documentTypeName?: string
  officialNumber?: string
  [key: string]: unknown
}

// Ánh xạ độ ưu tiên sang biến thể màu của StatusBadge
const PRIORITY_VARIANT: Record<string, StatusBadgeVariant> = {
  Cao: 'bad',
  'Ưu tiên': 'warn',
  'Bình thường': 'neutral',
}

// Ánh xạ trạng thái văn bản sang biến thể màu của StatusBadge
function getQueueStatusVariant(status: string): StatusBadgeVariant {
  if (status === 'APPROVED' || status === 'PUBLISHED' || status === 'ISSUED') return 'ok'
  if (status === 'INITIAL_SIGNED') return 'accent'
  if (['SUBMITTED', 'PENDING_REVIEW', 'IN_REVIEW', 'LEADER_REVIEW', 'PENDING_APPROVAL', 'WAITING_APPROVAL'].includes(status)) return 'warn'
  if (status === 'REJECTED' || status === 'REVOKED') return 'bad'
  return 'neutral'
}

function normalizeWorkflowDocs(value: unknown): WorkflowDoc[] {
  const docs = Array.isArray(value)
    ? value
    : (value as { content?: unknown[]; items?: unknown[] })?.content ||
    (value as { content?: unknown[]; items?: unknown[] })?.items
  if (!Array.isArray(docs)) return []

  return docs.map((doc: Record<string, unknown>) => {
    const isOverdue = Boolean(doc.isOverdue)
    const pendingDays = typeof doc.pendingDays === 'number' ? doc.pendingDays : 0
    const urgencyCd = ((doc.urgencyLevelCd || doc.urgencyLevel || '') as string).toUpperCase()

    let priority = 'Bình thường'
    if (isOverdue || pendingDays >= 3 || urgencyCd === 'URGENT' || urgencyCd === 'HIGH' || urgencyCd === 'HOA_TOC' || urgencyCd === 'KHAN') {
      priority = 'Cao'
    } else if (pendingDays > 0 || urgencyCd === 'PRIORITY' || urgencyCd === 'MEDIUM' || urgencyCd === 'THUONG_KHAN') {
      priority = 'Ưu tiên'
    }

    const docCode = (doc.docCode as string) || (doc.draftCode as string) || (doc.ref as string) || (doc.id ? String(doc.id) : '')
    const officialNumber = (doc.officialNumber as string) || ((doc as Record<string, unknown>)?.documentNumber as string) || undefined

    return {
      ...doc,
      docCode,
      ref: (doc.draftCode as string) || (doc.ref as string) || docCode,
      officialNumber,
      documentNumber: officialNumber,
      files: Array.isArray(doc.files) ? doc.files : [],
      unit: (doc.unit as string) || (doc.issuingDeptName as string) || (doc.issuingOrgNodeName as string) || (doc.currentHolder as string) || 'Chưa cập nhật',
      author: (doc.drafterFullName as string) || (doc.drafterUsername as string) || (doc.author as string) || (doc.createdBy as string) || (doc.creatorFullName as string) || (doc.creatorName as string) || (doc.creatorUsername as string) || 'Chưa cập nhật',
      pages: (doc.pages as number) ?? 0,
      priority,
      issuingOrgId: (doc.issuingOrgId as number) || (doc.issuingOrgNodeId as number) || (doc.orgNodeId as number) || undefined,
      orgNodeId: (doc.orgNodeId as number) || (doc.issuingOrgNodeId as number) || (doc.issuingOrgId as number) || undefined,
    } as WorkflowDoc
  })
}

export default function DuyetPage({ mode = 'approve' }: DuyetPageProps) {
  const permissions = usePermissions()
  const isPublishMode = mode === 'sign' || mode === 'publish'
  const [docs, setDocs] = useState<WorkflowDoc[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [selected, setSelected] = useState<string | number | null>(null)
  const [orgNodes, setOrgNodes] = useState<OrgNode[]>([])
  const [availableBooks, setAvailableBooks] = useState<{ id: number | string; bookName?: string; name?: string; numberPattern?: string }[]>([])
  const [action, setAction] = useState<Record<string | number, string>>({})
  const [showModal, setShowModal] = useState<{ id: string | number; act: string } | null>(null)
  const [keyword, setKeyword] = useState('')
  const [priorityFilter, setPriorityFilter] = useState('Tất cả')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(8)

  useEffect(() => {
    orgNodesApi
      .list()
      .then((res) => {
        const items = Array.isArray(res) ? res : (res as { content?: OrgNode[] })?.content || []
        setOrgNodes(items.length > 0 ? (items as OrgNode[]) : (DEFAULT_COMPLETE_ORG_NODES as unknown as OrgNode[]))
      })
      .catch(() => {
        setOrgNodes(DEFAULT_COMPLETE_ORG_NODES as unknown as OrgNode[])
      })

    if (isPublishMode) {
      documentBooksApi
        .list({ isClosed: false, size: 50 })
        .then((res) => {
          const items = (Array.isArray(res) ? res : (res as { content?: unknown[] })?.content || []) as { id: number | string; bookName?: string; name?: string; numberPattern?: string }[]
          setAvailableBooks(items)
        })
        .catch(() => {
          // Handled gracefully
        })
    }
  }, [isPublishMode])

  const openModal = (id: string | number, act: string) => {
    setError('')
    setShowModal({ id, act })
  }

  /**
   * Kiến trúc tải hàng đợi xét duyệt (Queue Batch Architecture):
   * Sử dụng Promise.allSettled song song trên các endpoints phân hệ duyệt:
   * - pendingReview & reviewInbox: Văn bản được gán trực tiếp cho người dùng/vai trò hiện tại.
   * - drafts theo reviewStatuses: Đảm bảo không bỏ sót các dự thảo đang chờ duyệt ở các phân hệ liên phòng ban.
   * Kết quả được gộp và khử trùng lặp (deduped by ID) phía frontend để hiển thị danh sách duy nhất.
   */
  const fetchDocs = useCallback(() => {
    setLoading(true)
    setError('')
    if (mode === 'initial_sign' || mode === 'approve') {
      const reviewStatuses = ['IN_REVIEW', 'SUBMITTED', 'PENDING_APPROVAL']
      Promise.allSettled([
        documentsApi.pendingReview({ size: QUEUE_PAGE_SIZE }),
        documentsApi.reviewInbox({ size: QUEUE_PAGE_SIZE }).catch(() => ({ content: [] })),
        ...reviewStatuses.map((status) =>
          documentsApi.drafts({ status, size: QUEUE_PAGE_SIZE })
        ),
      ])
        .then(([pendingRes, inboxRes, ...draftResponses]) => {
          const pendingItems = [
            ...(pendingRes.status === 'fulfilled' ? normalizeWorkflowDocs(pendingRes.value) : []),
            ...(inboxRes.status === 'fulfilled' ? normalizeWorkflowDocs(inboxRes.value) : []),
          ]

          const mergedMap = new Map<string, WorkflowDoc>()

          // 1. Populate drafts from review-ready endpoints
          for (const res of draftResponses) {
            if (res.status === 'fulfilled') {
              const items = normalizeWorkflowDocs(res.value)
              for (const item of items) {
                if (item.id !== undefined && item.id !== null) {
                  mergedMap.set(String(item.id), item)
                }
              }
            }
          }

          // 2. Overlay pending-review items with SLA metadata
          for (const item of pendingItems) {
            if (item.id === undefined || item.id === null) continue
            const key = String(item.id)
            const existing = mergedMap.get(key)
            if (existing) {
              mergedMap.set(key, {
                ...existing,
                ...item,
                status: item.status || existing.status,
                statusCd: item.statusCd || existing.statusCd || item.status || existing.status,
                unit: existing.unit !== 'Chưa cập nhật' ? existing.unit : item.unit,
                author: existing.author !== 'Chưa cập nhật' ? existing.author : item.author,
                priority: item.priority !== 'Bình thường' ? item.priority : existing.priority,
                urgencyLevelCd: existing.urgencyLevelCd || item.urgencyLevelCd,
                documentTypeCd: existing.documentTypeCd || item.documentTypeCd,
              })
            } else {
              mergedMap.set(key, {
                ...item,
                status: item.status,
                statusCd: item.statusCd || item.status,
              })
            }
          }

          // Phân loại tài liệu theo Mode chuẩn Backend (Mục 4.1 & 5.8 trong API_DOCUMENTATION_FE):
          const allReviewDocs = Array.from(mergedMap.values())
          if (mode === 'initial_sign') {
            // Cán bộ thẩm định / Trưởng phòng Ký nháy thể thức (UC13):
            // Hiển thị các văn bản ĐANG THẨM ĐỊNH chờ ký nháy / chuyển tiếp Lãnh đạo:
            // Trạng thái: IN_REVIEW, SUBMITTED, PENDING_REVIEW, WAITING_APPROVAL
            // Backend giữ văn bản ở IN_REVIEW sau khi ký nháy để hỗ trợ nhiều bên cùng ký nháy.
            // Chỉ ẩn khi văn bản đã được chuyển tiếp sang Lãnh đạo (PENDING_APPROVAL) hoặc các bước sau.
            const waitingInitialSign = allReviewDocs.filter((d) => {
              const status = getDocumentStatus(d)
              const alreadyPassedReview =
                status === 'PENDING_APPROVAL' ||
                status === 'INITIAL_SIGNED' ||
                status === 'APPROVED' ||
                status === 'PENDING_SIGN' ||
                status === 'ISSUED' ||
                status === 'PUBLISHED' ||
                status === 'REJECTED' ||
                status === 'NEEDS_REVISION'

              return ['IN_REVIEW', 'SUBMITTED', 'PENDING_REVIEW', 'WAITING_APPROVAL'].includes(status) && !alreadyPassedReview
            })
            setDocs(waitingInitialSign)
          } else {
            // Lãnh đạo Phê duyệt nội dung & Bút phê chỉ đạo (UC12):
            // Hiển thị các văn bản ĐÃ QUA THẨM ĐỊNH sẵn sàng cho Lãnh đạo (PENDING_APPROVAL, INITIAL_SIGNED, LEADER_REVIEW)
            const forLeader = allReviewDocs.filter((d) => {
              const status = getDocumentStatus(d)
              if (['APPROVED', 'PENDING_SIGN', 'ISSUED', 'PUBLISHED', 'REJECTED', 'NEEDS_REVISION', 'DRAFT'].includes(status)) {
                return false
              }
              const isReadyForLeader =
                status === 'PENDING_APPROVAL' ||
                status === 'INITIAL_SIGNED' ||
                status === 'LEADER_REVIEW'

              return isReadyForLeader
            })
            setDocs(forLeader)
          }
        })
        .catch(() => setError('Không thể tải danh sách văn bản chờ xử lý. Vui lòng thử lại.'))
        .finally(() => setLoading(false))
    } else {
      // mode === 'sign': Fetch documents ready to be signed & published (PENDING_SIGN, APPROVED, ISSUED)
      Promise.allSettled([
        documentsApi.pendingSign({ size: QUEUE_PAGE_SIZE }),
        documentsApi.pendingPublish({ size: QUEUE_PAGE_SIZE }),
        documentsApi.drafts({ status: 'APPROVED', size: QUEUE_PAGE_SIZE }),
        documentsApi.drafts({ status: 'ISSUED', size: QUEUE_PAGE_SIZE }),
      ])
        .then(([signRes, pubRes, draftRes, issuedRes]) => {
          const uniqueMap = new Map<string | number, WorkflowDoc>()
          const addItems = (res: PromiseSettledResult<unknown>) => {
            if (res.status === 'fulfilled') {
              for (const doc of normalizeWorkflowDocs(res.value)) {
                if (!doc.id) continue
                const existing = uniqueMap.get(doc.id)
                if (existing) {
                  uniqueMap.set(doc.id, {
                    ...existing,
                    ...doc,
                    officialNumber: doc.officialNumber || existing.officialNumber,
                    documentNumber: doc.documentNumber || existing.documentNumber,
                  })
                } else {
                  uniqueMap.set(doc.id, doc)
                }
              }
            }
          }
          addItems(signRes)
          addItems(pubRes)
          addItems(draftRes)
          addItems(issuedRes)
          setDocs(Array.from(uniqueMap.values()))
        })
        .catch(() => setError('Không thể tải danh sách văn bản chờ xử lý. Vui lòng thử lại.'))
        .finally(() => setLoading(false))
    }
  }, [mode])

  useEffect(() => {
    fetchDocs()
    window.addEventListener(DOCUMENT_CHANGE_EVENT, fetchDocs)
    return () => {
      window.removeEventListener(DOCUMENT_CHANGE_EVENT, fetchDocs)
    }
  }, [fetchDocs])

  const pendingDocs = docs.filter((d) => (d.id !== undefined && d.id !== null ? !action[d.id] : true)).filter((d) => {
    const q = keyword.trim().toLowerCase()
    const matchKw =
      !q ||
      d.title?.toLowerCase().includes(q) ||
      (d.summary as string)?.toLowerCase().includes(q) ||
      (d.docCode || d.ref)?.toLowerCase().includes(q) ||
      (d.officialNumber as string)?.toLowerCase().includes(q) ||
      (d.documentNumber as string)?.toLowerCase().includes(q) ||
      d.author?.toLowerCase().includes(q) ||
      d.unit?.toLowerCase().includes(q)
    const matchPriority = priorityFilter === 'Tất cả' || priorityFilter === 'Tất cả độ ưu tiên' || d.priority === priorityFilter
    return matchKw && matchPriority
  })

  const totalPages = Math.ceil(pendingDocs.length / pageSize) || 1
  const paginatedDocs = pendingDocs.slice((page - 1) * pageSize, page * pageSize)

  return (
    <div className="p-6 space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display font-bold text-ink text-lg">
            {mode === 'initial_sign'
              ? 'Thẩm định & Ký nháy thể thức'
              : mode === 'approve'
              ? 'Phê duyệt văn bản Lãnh đạo'
              : 'Cấp số & Phát hành văn bản'}
          </h1>
          <p className="text-dim text-xs mt-0.5">
            {mode === 'initial_sign'
              ? 'Rà soát thể thức văn bản hành chính, kiểm tra tệp PDF và thực hiện ký nháy xác nhận trước khi trình Lãnh đạo'
              : mode === 'approve'
              ? 'Lãnh đạo Ban Giám hiệu xem xét văn bản đã thẩm định, ghi bút phê chỉ đạo và phê duyệt nội dung'
              : 'Bộ phận Văn thư tiếp nhận văn bản đã duyệt, vào sổ văn bản, cấp số hiệu chính thức và ban hành'}
          </p>
        </div>
      </div>

      <div className="flex items-center gap-3 flex-wrap">
        <input
          value={keyword}
          onChange={(e) => {
            setKeyword(e.target.value)
            setPage(1)
          }}
          placeholder="Tìm từ khóa, số hiệu..."
          className="bg-canvas border border-rule rounded-sm px-3.5 py-2 text-xs text-ink focus:border-brand w-64"
        />
        <select
          value={priorityFilter}
          onChange={(e) => {
            setPriorityFilter(e.target.value)
            setPage(1)
          }}
          className="bg-canvas border border-rule rounded-sm px-3 py-2 text-xs text-ink focus:border-brand"
        >
          <option value="Tất cả">Tất cả độ ưu tiên</option>
          <option>Cao</option>
          <option>Ưu tiên</option>
          <option>Bình thường</option>
        </select>
      </div>

      {message && (
        <AlertBanner variant="ok" onClose={() => setMessage('')}>
          {message}
        </AlertBanner>
      )}

      {error && (
        <AlertBanner
          variant="warn"
          action={
            <button
              type="button"
              onClick={fetchDocs}
              className="px-2.5 py-1 bg-canvas border border-rule rounded-sm text-xs font-medium text-ink hover:border-brand cursor-pointer"
            >
              Thử lại
            </button>
          }
        >
          {error}
        </AlertBanner>
      )}

      <div className="w-full">
        {loading ? (
          <div className="p-12 text-center text-faint text-xs">Đang tải dữ liệu...</div>
        ) : pendingDocs.length === 0 ? (
          <div className="p-16 text-center text-xs bg-canvas border border-rule rounded-sm space-y-2">
            <p className="font-medium text-ink">Không có văn bản nào cần xử lý.</p>
            <p className="text-dim text-[11px]">
              {mode === 'initial_sign'
                ? 'Gợi ý: Văn bản sau khi soạn thảo xong cần bấm "Trình duyệt" để xuất hiện tại đây cho chuyên viên thẩm định và ký nháy.'
                : mode === 'approve'
                ? 'Gợi ý: Văn bản sau khi được chuyên viên ký nháy thể thức sẽ tự động xuất hiện tại đây để Lãnh đạo phê duyệt.'
                : 'Gợi ý: Văn bản sau khi được Lãnh đạo phê duyệt sẽ tự động chuyển sang danh sách này để Văn thư vào sổ, cấp số và phát hành.'}
            </p>
          </div>
        ) : (
          <div className="bg-canvas rounded-sm border border-rule overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
              <thead className="bg-surface border-b border-rule">
                <tr>
                  <th className="px-4 py-3.5 text-dim font-semibold text-xs w-36 whitespace-nowrap">Mã văn bản</th>
                  <th className="px-4 py-3.5 text-dim font-semibold text-xs">Trích yếu</th>
                  <th className="px-4 py-3.5 text-dim font-semibold text-xs w-44 whitespace-nowrap">Đơn vị</th>
                  <th className="px-4 py-3.5 text-dim font-semibold text-xs w-36 whitespace-nowrap">Trạng thái</th>
                  <th className="px-4 py-3.5 text-dim font-semibold text-xs w-28 whitespace-nowrap">Độ ưu tiên</th>
                  <th className="px-4 py-3.5 text-dim font-semibold text-xs text-right min-w-[340px] whitespace-nowrap">Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {paginatedDocs.map((doc) => {
                  const hasNumber = Boolean(doc.officialNumber || (doc as Record<string, unknown>)?.documentNumber)
                  const displayNum = (doc.officialNumber as string) || ((doc as Record<string, unknown>)?.documentNumber as string) || ''
                  const docStatus = getDocumentStatus(doc)
                  return (
                    <tr
                      key={doc.id}
                      onClick={() => setSelected(s => (s === doc.id ? null : doc.id!))}
                      className={`border-b border-rule hover:bg-surface cursor-pointer transition-colors ${selected === doc.id ? 'bg-brand/5' : ''}`}
                      title="Nhấp vào dòng để mở cửa sổ xem chi tiết và bản xem trước của tệp"
                    >
                      <td className="px-4 py-3.5 font-mono tabular-nums text-xs">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="text-brand font-bold">{doc.docCode || doc.ref || doc.id}</span>
                          {(Boolean(doc.signatureHash) ||
                            (typeof doc.primaryFilePath === 'string' && doc.primaryFilePath.includes('initial_signed')) ||
                            action[doc.id!] === 'initial_sign') && (
                            <span
                              className="bg-brand/5 text-brand border border-brand/30 text-[10px] px-1.5 py-0.5 rounded-sm font-medium"
                              title="Tệp PDF đã được ký nháy thể thức xác nhận"
                            >
                              Đã ký nháy
                            </span>
                          )}
                          {isPublishMode && hasNumber ? (
                            <span
                              className="bg-ok/5 text-ok border border-ok/30 text-[10px] px-1.5 py-0.5 rounded-sm font-semibold tabular-nums"
                              title="Số hiệu văn bản chính thức đã cấp"
                            >
                              Số: {displayNum}
                            </span>
                          ) : isPublishMode ? (
                            <span
                              className="bg-warn/5 text-warn border border-warn/30 text-[10px] px-1.5 py-0.5 rounded-sm font-medium"
                              title="Văn bản chưa vào sổ cấp số"
                            >
                              Chờ cấp số
                            </span>
                          ) : null}
                          {Boolean(doc.isOverdue) && (
                            <span
                              className="bg-bad/5 text-bad border border-bad/30 text-[10px] px-1.5 py-0.5 rounded-sm font-semibold"
                              title={`Quá hạn xử lý SLA (${doc.pendingDays ?? 3} ngày)`}
                            >
                              Quá hạn
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3.5 text-ink font-medium max-w-md truncate">{doc.title}</td>
                      <td className="px-4 py-3.5 text-dim">{doc.unit}</td>
                      <td className="px-4 py-3.5">
                        <StatusBadge variant={getQueueStatusVariant(docStatus)}>
                          {DOCUMENT_STATUS_LABELS[docStatus] ?? doc.status ?? 'Chờ xử lý'}
                        </StatusBadge>
                      </td>
                      <td className="px-4 py-3.5">
                        <StatusBadge variant={PRIORITY_VARIANT[doc.priority || 'Bình thường'] ?? 'neutral'}>
                          {doc.priority || 'Bình thường'}
                        </StatusBadge>
                      </td>
                      <td className="px-4 py-3.5 text-right" onClick={e => e.stopPropagation()}>
                        <div className="flex items-center justify-end gap-3 whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => setSelected(s => (s === doc.id ? null : doc.id!))}
                            className="text-xs text-dim hover:text-ink hover:underline font-medium inline-flex items-center gap-1 cursor-pointer transition-colors"
                            title="Mở xem chi tiết hồ sơ & tệp PDF đính kèm"
                          >
                            <svg className="w-3.5 h-3.5 text-brand shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                            </svg>
                            <span>Xem PDF</span>
                          </button>
                          {mode === 'initial_sign' ? (
                            permissions.canInitialSign ? (
                              <>
                                <button
                                  onClick={() => openModal(doc.id!, 'initial_sign')}
                                  className="text-xs text-brand hover:underline font-semibold cursor-pointer transition-colors"
                                  title="Đóng dấu ký nháy thể thức điện tử lên file PDF"
                                >
                                  Ký nháy thể thức
                                </button>
                                {(permissions.canApproveDocument || permissions.canInitialSign) && (
                                  <button
                                    onClick={() => openModal(doc.id!, 'approve')}
                                    className="text-xs text-ok hover:underline font-semibold cursor-pointer transition-colors"
                                    title="Chuyển tiếp Lãnh đạo phê duyệt nội dung"
                                  >
                                    Chuyển Lãnh đạo
                                  </button>
                                )}
                                <button
                                  onClick={() => openModal(doc.id!, 'revision')}
                                  className="text-xs text-warn hover:underline font-medium cursor-pointer transition-colors"
                                  title="Yêu cầu sửa đổi hoàn thiện thể thức"
                                >
                                  Yêu cầu sửa
                                </button>
                                <button
                                  onClick={() => openModal(doc.id!, 'reject')}
                                  className="text-xs text-bad hover:underline font-medium cursor-pointer transition-colors"
                                  title="Từ chối thể thức"
                                >
                                  Từ chối
                                </button>
                              </>
                            ) : (
                              <span className="text-xs text-faint italic px-2">Chỉ xem</span>
                            )
                          ) : mode === 'approve' ? (
                            permissions.canApproveDocument ? (
                              <>
                                <button
                                  onClick={() => openModal(doc.id!, 'approve')}
                                  className="text-xs text-ok hover:underline font-semibold cursor-pointer transition-colors"
                                  title="Phê duyệt nội dung văn bản"
                                >
                                  Phê duyệt
                                </button>
                                {permissions.canPublishDocument && (
                                  <button
                                    onClick={() => openModal(doc.id!, 'publish')}
                                    className="text-xs text-brand hover:underline font-semibold cursor-pointer transition-colors"
                                    title="Ký số PKI và phát hành văn bản chính thức"
                                  >
                                    Phát hành
                                  </button>
                                )}
                                <button
                                  onClick={() => openModal(doc.id!, 'revision')}
                                  className="text-xs text-warn hover:underline font-medium cursor-pointer transition-colors"
                                  title="Yêu cầu sửa đổi nội dung"
                                >
                                  Yêu cầu sửa
                                </button>
                                <button
                                  onClick={() => openModal(doc.id!, 'reject')}
                                  className="text-xs text-bad hover:underline font-medium cursor-pointer transition-colors"
                                  title="Từ chối phê duyệt"
                                >
                                  Từ chối
                                </button>
                              </>
                            ) : (
                              <span className="text-xs text-faint italic px-2">Chỉ xem</span>
                            )
                          ) : (
                            // isPublishMode (/phat-hanh)
                            permissions.canPublishDocument || permissions.canAssignDocumentNumber ? (
                              <>
                                {!hasNumber ? (
                                  <>
                                    {permissions.canAssignDocumentNumber && (
                                      <button
                                        onClick={() => openModal(doc.id!, 'assign_number')}
                                        className="text-xs text-brand hover:underline font-semibold cursor-pointer transition-colors"
                                        title="Đăng ký vào sổ văn bản và cấp số chính thức (Bước 4.1 Kịch bản B)"
                                      >
                                        Cấp số
                                      </button>
                                    )}
                                    {permissions.canPublishDocument && (
                                      <button
                                        onClick={() => openModal(doc.id!, 'publish')}
                                        className="text-xs text-ok hover:underline font-semibold cursor-pointer transition-colors"
                                        title="Ký số PKI và phát hành văn bản chính thức"
                                      >
                                        Phát hành
                                      </button>
                                    )}
                                  </>
                                ) : (
                                  permissions.canPublishDocument && (
                                    <button
                                      onClick={() => openModal(doc.id!, 'publish')}
                                      className="text-xs text-ok hover:underline font-semibold cursor-pointer transition-colors"
                                      title="Niêm phong ký số PKI và phát hành chính thức văn bản (Bước 4.2 Kịch bản B)"
                                    >
                                      Phát hành chính thức
                                    </button>
                                  )
                                )}
                                <button
                                  onClick={() => openModal(doc.id!, 'revision')}
                                  className="text-xs text-warn hover:underline font-medium cursor-pointer transition-colors"
                                  title="Yêu cầu sửa đổi hoàn thiện thể thức"
                                >
                                  Yêu cầu sửa
                                </button>
                                <button
                                  onClick={() => openModal(doc.id!, 'reject')}
                                  className="text-xs text-bad hover:underline font-medium cursor-pointer transition-colors"
                                  title="Từ chối phát hành"
                                >
                                  Từ chối
                                </button>
                              </>
                            ) : (
                              <span className="text-xs text-faint italic px-2">Chỉ xem</span>
                            )
                          )}
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
              </table>
            </div>

            <PaginationControls
              page={page}
              totalPages={totalPages}
              totalElements={pendingDocs.length}
              pageSize={pageSize}
              onPageChange={setPage}
              onPageSizeChange={setPageSize}
              itemName="văn bản"
            />
          </div>
        )}
      </div>

      {/* Cửa sổ slide-over tích hợp toàn diện hồ sơ văn bản (Đính kèm, Xem trước, Lịch sử, Luồng xử lý) */}
      <DocumentDetailDrawer
        documentId={selected}
        isOpen={Boolean(selected)}
        onClose={() => setSelected(null)}
        onReload={() => fetchDocs()}
        mode={mode}
        onWorkflowAction={(act, id) => openModal(id, act)}
      />

      <WorkflowActionModal
        modalData={showModal}
        docs={docs}
        mode={mode}
        isPublishMode={isPublishMode}
        availableBooks={availableBooks}
        orgNodes={orgNodes}
        onClose={() => setShowModal(null)}
        onViewPdf={(id) => {
          setSelected(id)
          setShowModal(null)
        }}
        onSuccess={(targetId, act, successMsg, assignedNum) => {
          if (assignedNum && act === 'assign_number') {
            setDocs((prev) =>
              prev.map((d) =>
                String(d.id) === String(targetId)
                  ? {
                      ...d,
                      officialNumber: assignedNum,
                      documentNumber: assignedNum,
                      status: 'ISSUED',
                      statusCd: 'ISSUED',
                    }
                  : d
              )
            )
          } else {
            setAction((prev) => ({ ...prev, [targetId]: act }))
            setDocs((prev) => prev.filter((d) => String(d.id) !== String(targetId)))
          }
          setSelected(null)
          setMessage(successMsg)
          toast.success(successMsg)
          fetchDocs()
        }}
      />
    </div>
  )
}
