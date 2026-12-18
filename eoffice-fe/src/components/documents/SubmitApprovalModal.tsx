// Modal trình duyệt văn bản và chọn tuyến/cán bộ thẩm định
import { useState, useEffect, useMemo, type ChangeEvent, type FormEvent } from 'react'
import axios from 'axios'
import documentsApi from '../../api/documents.api'
import type { DocumentDetailResponse, SubmissionOptionsResponse, SubmissionRoute } from '../../api/types'
import AlertBanner from '../common/AlertBanner'

interface Approver {
  userId?: number | string
  id?: number | string
  username?: string
  fullName?: string
  name?: string
  positionCd?: string
  positionName?: string
  orgNodeId?: number
  orgNodeName?: string
  role?: string
}

interface SubmitApprovalModalProps {
  documentId: string | number
  documentTitle: string
  hasContentOrAttachment?: boolean
  hasSummary?: boolean
  hasPdfAttachment?: boolean
  onClose: () => void
  onSuccess: (message: string) => void
}

const REVIEWER_POSITIONS = new Set([
  'TK', 'PK', 'TP', 'PP', 'DEAN', 'VICE_DEAN', 'HEAD', 'VICE_HEAD',
  'TRUONG_PHONG', 'PHO_PHONG', 'TRUONG_KHOA', 'PHO_KHOA', 'REVIEWER',
  'THAM_DINH', 'CAN_BO_THAM_DINH', 'CHUYEN_VIEN'
])
const LEADER_POSITIONS = new Set([
  'HT', 'PHT', 'RECTOR', 'VICE_RECTOR', 'LEADER', 'ADMIN', 'SYSTEM_ADMIN',
  'HIEU_TRUONG', 'PHO_HIEU_TRUONG', 'BAN_GIAM_HIEU', 'BGH', 'LANH_DAO', 'GIAM_DOC', 'PHO_GIAM_DOC'
])

function getPositionDisplayName(pos?: string): string {
  if (!pos) return 'Cán bộ'
  const p = pos.toUpperCase()
  switch (p) {
    case 'HT':
    case 'RECTOR':
    case 'HIEU_TRUONG':
      return 'Hiệu trưởng'
    case 'PHT':
    case 'VICE_RECTOR':
    case 'PHO_HIEU_TRUONG':
      return 'Phó Hiệu trưởng'
    case 'TK':
    case 'DEAN':
    case 'TRUONG_KHOA':
      return 'Trưởng khoa'
    case 'PK':
    case 'VICE_DEAN':
    case 'PHO_KHOA':
      return 'Phó Trưởng khoa'
    case 'TP':
    case 'HEAD':
    case 'TRUONG_PHONG':
      return 'Trưởng phòng'
    case 'PP':
    case 'VICE_HEAD':
    case 'PHO_PHONG':
      return 'Phó Trưởng phòng'
    case 'VT':
    case 'CLERK':
      return 'Văn thư'
    case 'GV':
    case 'LECTURER':
      return 'Giảng viên'
    case 'REVIEWER':
    case 'THAM_DINH':
      return 'Cán bộ thẩm định'
    case 'LEADER':
    case 'LANH_DAO':
      return 'Lãnh đạo'
    case 'ADMIN':
    case 'SYSTEM_ADMIN':
      return 'Quản trị viên'
    default:
      return pos
  }
}

function filterApproversForRoute(
  route: SubmissionRoute,
  pool: Approver[],
  opts: SubmissionOptionsResponse | null
): Approver[] {
  if (route === 'CLERK_QUEUE') return []

  // 1. Tuyến trong submissionOptions có danh sách approvers cụ thể từ backend
  const match = opts?.routes?.find((r) => r.route === route)
  if (match?.approvers && match.approvers.length > 0) {
    return match.approvers
  }

  // 2. Lọc theo nhóm chức vụ từ danh sách ứng viên đủ điều kiện
  if (route === 'REVIEW') {
    const reviewers = pool.filter((a) => {
      const p = (a.positionCd || '').toUpperCase()
      const role = (((a as Record<string, unknown>).role || '') as string).toUpperCase()
      const title = (a.positionName || '').toLowerCase()
      return (
        REVIEWER_POSITIONS.has(p) ||
        role === 'REVIEWER' ||
        title.includes('thẩm định') ||
        title.includes('trưởng') ||
        title.includes('phó')
      )
    })
    if (reviewers.length > 0) return reviewers
  } else if (route === 'LEADER_APPROVAL') {
    const leaders = pool.filter((a) => {
      const p = (a.positionCd || '').toUpperCase()
      const role = (((a as Record<string, unknown>).role || '') as string).toUpperCase()
      const title = (a.positionName || '').toLowerCase()
      return (
        LEADER_POSITIONS.has(p) ||
        role === 'LEADER' ||
        role === 'ADMIN' ||
        role === 'SYSTEM_ADMIN' ||
        title.includes('hiệu trưởng') ||
        title.includes('lãnh đạo') ||
        title.includes('giám hiệu')
      )
    })
    if (leaders.length > 0) return leaders
  }

  // Dự phòng: loại bỏ các tài khoản thuần văn thư (CLERK) nếu đang cần người duyệt
  const nonClerks = pool.filter((a) => {
    const p = (a.positionCd || '').toUpperCase()
    const role = (((a as Record<string, unknown>).role || '') as string).toUpperCase()
    return p !== 'CLERK' && p !== 'VT' && role !== 'CLERK'
  })
  return nonClerks.length > 0 ? nonClerks : pool
}

export default function SubmitApprovalModal({
  documentId,
  documentTitle,
  hasContentOrAttachment = true,
  hasSummary = true,
  hasPdfAttachment,
  onClose,
  onSuccess,
}: SubmitApprovalModalProps) {
  const [allApprovers, setAllApprovers] = useState<Approver[]>([])
  const [selectedTarget, setSelectedTarget] = useState<string>('')
  const [selectedApproverId, setSelectedApproverId] = useState<string | number>('')
  const [submissionOptions, setSubmissionOptions] = useState<SubmissionOptionsResponse | null>(null)
  const [selectedRoute, setSelectedRoute] = useState<SubmissionRoute>('REVIEW')
  const [submitNote, setSubmitNote] = useState('')
  const [summaryInput, setSummaryInput] = useState('')
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [hasPdf, setHasPdf] = useState<boolean>(Boolean(hasPdfAttachment))
  const [uploadingPdf, setUploadingPdf] = useState(false)
  const [uploadSuccessMsg, setUploadSuccessMsg] = useState('')

  useEffect(() => {
    let mounted = true
    setLoading(true)
    setError('')

    // Tải song song từ Backend: Tùy chọn tuyến duyệt (submission-options), Danh sách cán bộ đủ điều kiện (eligible-approvers), Chi tiết văn bản
    Promise.allSettled([
      documentsApi.submissionOptions(documentId),
      documentsApi.eligibleApprovers(documentId),
      documentsApi.details(documentId),
    ])
      .then(([subOptionsRes, approverRes, detailRes]) => {
        if (!mounted) return

        let opts: SubmissionOptionsResponse | null = null
        if (subOptionsRes.status === 'fulfilled') {
          opts = subOptionsRes.value
          setSubmissionOptions(opts)
        } else if (subOptionsRes.status === 'rejected') {
          const errData = (subOptionsRes.reason as { response?: { data?: { message?: string } } })?.response?.data
          if (errData?.message) {
            setError(errData.message)
          }
        }

        // Tập hợp toàn bộ danh sách cán bộ hợp lệ trả về từ Backend (loại bỏ trùng lặp theo ID)
        const poolMap = new Map<string | number, Approver>()

        if (approverRes.status === 'fulfilled') {
          const res = approverRes.value
          const list = Array.isArray(res)
            ? res
            : (res as { data?: Approver[]; content?: Approver[] })?.data ||
            (res as { content?: Approver[] })?.content ||
            []
          for (const a of list as Approver[]) {
            const key = a.userId ?? a.id
            if (key) poolMap.set(key, a)
          }
        }

        if (opts?.routes) {
          for (const r of opts.routes) {
            if (r.approvers) {
              for (const a of r.approvers) {
                const key = a.userId ?? (a as Approver).id
                if (key) poolMap.set(key, a)
              }
            }
          }
        }

        const pool = Array.from(poolMap.values())
        setAllApprovers(pool)

        if (detailRes.status === 'fulfilled') {
          const detail = detailRes.value as DocumentDetailResponse
          const attachments = detail.attachments || []
          const primaryFilePath = detail.primaryFilePath || detail.primaryFileUrl || ''
          const foundPdf =
            attachments.some(
              (a) =>
                a.fileExtension?.toLowerCase() === 'pdf' ||
                a.originalFileName?.toLowerCase().endsWith('.pdf')
            ) || primaryFilePath.toLowerCase().includes('.pdf')
          setHasPdf(Boolean(hasPdfAttachment || foundPdf))
        } else if (hasPdfAttachment !== undefined) {
          setHasPdf(Boolean(hasPdfAttachment))
        }
      })
      .catch(() => {
        if (!mounted) return
        setError('Không thể tải thông tin hồ sơ và danh sách cán bộ duyệt. Vui lòng thử lại.')
      })
      .finally(() => {
        if (mounted) setLoading(false)
      })

    return () => {
      mounted = false
    }
  }, [documentId, hasPdfAttachment])

  // Danh sách các tuyến gửi duyệt khả dụng theo Backend
  const availableRoutes = useMemo(() => {
    const routesFromBackend = submissionOptions?.routes?.map((r) => r.route) || []
    const baseList: Array<{ route: SubmissionRoute; label: string; desc: string }> = [
      { route: 'REVIEW', label: 'Thẩm định', desc: 'Gửi Trưởng/Phó khoa/phòng thẩm định & ký nháy (IN_REVIEW)' },
      { route: 'LEADER_APPROVAL', label: 'Trình Lãnh đạo', desc: 'Gửi Ban Giám hiệu phê duyệt (PENDING_APPROVAL)' },
      { route: 'CLERK_QUEUE', label: 'Hàng chờ Văn thư', desc: 'Chuyển thẳng Văn thư tiếp nhận cấp số (APPROVED)' },
    ]

    if (routesFromBackend.length > 0) {
      const set = new Set<SubmissionRoute>(routesFromBackend)
      const filtered = baseList.filter((item) => set.has(item.route))
      if (filtered.length > 0) return filtered
    }

    return baseList
  }, [submissionOptions])

  // Gom toàn bộ tùy chọn người nhận duyệt vào 1 danh sách phân nhóm duy nhất
  interface ApprovalChoice {
    value: string
    label: string
    route: SubmissionRoute
    approverId?: number
  }

  interface ApprovalGroup {
    group: string
    route: SubmissionRoute
    choices: ApprovalChoice[]
  }

  const approvalGroups = useMemo<ApprovalGroup[]>(() => {
    const groups: ApprovalGroup[] = []

    for (const r of availableRoutes) {
      if (r.route === 'CLERK_QUEUE') {
        groups.push({
          group: 'Hàng chờ Văn thư (Tiếp nhận & Cấp số)',
          route: 'CLERK_QUEUE',
          choices: [
            {
              value: 'CLERK_QUEUE:',
              label: 'Chuyển thẳng Hàng chờ Văn thư (Không cần cá nhân duyệt)',
              route: 'CLERK_QUEUE',
            },
          ],
        })
      } else {
        const list = filterApproversForRoute(r.route, allApprovers, submissionOptions)
        if (list.length > 0) {
          groups.push({
            group:
              r.route === 'REVIEW'
                ? 'Cán bộ Thẩm định (Ký nháy thể thức)'
                : 'Lãnh đạo Ban Giám hiệu (Phê duyệt & Ký số)',
            route: r.route,
            choices: list.map((item) => {
              const id = item.userId ?? item.id
              const title = item.positionName || getPositionDisplayName(item.positionCd)
              const unit = item.orgNodeName ? ` (${item.orgNodeName})` : ''
              return {
                value: `${r.route}:${id}`,
                label: `${item.fullName || item.name || item.username} — ${title}${unit}`,
                route: r.route,
                approverId: id ? Number(id) : undefined,
              }
            }),
          })
        }
      }
    }
    return groups
  }, [availableRoutes, allApprovers, submissionOptions])

  // Tự động chọn lựa chọn đầu tiên khi danh sách tải xong
  useEffect(() => {
    if (approvalGroups.length > 0) {
      const allChoices = approvalGroups.flatMap((g) => g.choices)
      const exists = allChoices.some((c) => c.value === selectedTarget)
      if (!exists && allChoices.length > 0) {
        const first = allChoices[0]
        setSelectedTarget(first.value)
        setSelectedRoute(first.route)
        setSelectedApproverId(first.approverId ?? '')
      }
    } else {
      setSelectedTarget('')
      setSelectedApproverId('')
    }
  }, [approvalGroups, selectedTarget])

  async function handleQuickUploadPdf(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return

    const ext = file.name.split('.').pop()?.toLowerCase()
    if (ext !== 'pdf') {
      setError('Hệ thống chỉ chấp nhận tệp định dạng PDF (.pdf) để ký nháy và ký số.')
      e.target.value = ''
      return
    }

    if (file.size > 25 * 1024 * 1024) {
      setError('Dung lượng tệp PDF vượt quá giới hạn 25MB.')
      e.target.value = ''
      return
    }

    setUploadingPdf(true)
    setError('')
    setUploadSuccessMsg('')

    try {
      await documentsApi.uploadAttachment(documentId, file, true)
      setHasPdf(true)
      setUploadSuccessMsg(`Đã tải lên tệp PDF "${file.name}" làm tệp chính thành công!`)
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message
      setError(msg || 'Không thể tải lên tệp PDF. Vui lòng thử lại.')
    } finally {
      setUploadingPdf(false)
      e.target.value = ''
    }
  }

  const isQueueMode = selectedRoute === 'CLERK_QUEUE'

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()

    if (!selectedTarget) {
      return setError('Vui lòng chọn người nhận duyệt hoặc tuyến xử lý.')
    }
    const [routeStr, approverIdStr] = selectedTarget.split(':')
    const route = (routeStr || selectedRoute) as SubmissionRoute
    const isQueue = route === 'CLERK_QUEUE'
    const approverUserId = approverIdStr ? Number(approverIdStr) : undefined

    if (!isQueue && !approverUserId) {
      return setError('Vui lòng chọn cán bộ có thẩm quyền phê duyệt.')
    }
    if (!submitNote.trim()) {
      return setError('Vui lòng nhập ghi chú trình duyệt.')
    }
    const effectiveSummary = hasSummary || Boolean(summaryInput.trim())
    if (!effectiveSummary) {
      return setError('Hồ sơ chưa hoàn thiện: Trích yếu văn bản không được để trống. Vui lòng nhập trích yếu bên dưới.')
    }
    if (!hasContentOrAttachment) {
      return setError('Hồ sơ chưa hoàn thiện: Bắt buộc phải có tệp đính kèm chính (DOCX hoặc PDF) hoặc nội dung chi tiết.')
    }
    if (!hasPdf) {
      return setError(
        'Hồ sơ chưa có tệp đính kèm chính định dạng PDF. Quy trình Ký nháy thể thức và Ký số PKI yêu cầu bắt buộc tệp chính phải là định dạng PDF (.pdf). Vui lòng tải lên tệp PDF bên dưới trước khi trình duyệt.'
      )
    }

    setSubmitting(true)
    setError('')
    try {
      if (!hasSummary && summaryInput.trim()) {
        await documentsApi.update(documentId, {
          title: documentTitle || `Văn bản #${documentId}`,
          summary: summaryInput.trim(),
          changeSummary: 'Bổ sung trích yếu văn bản trước khi gửi duyệt',
        })
      }
      await documentsApi.submitApproval(documentId, {
        approverUserId: !isQueue && approverUserId ? approverUserId : undefined,
        route,
        submitNote: submitNote.trim(),
      })
      onSuccess(`Đã gửi trình duyệt văn bản #${documentId} thành công!`)
      onClose()
    } catch (err: unknown) {
      if (axios.isAxiosError(err)) {
        const serverMsg = err.response?.data?.message
        const errorCode = err.response?.data?.errorCode
        let msg = serverMsg || 'Gửi trình duyệt thất bại. Vui lòng thử lại.'
        if (errorCode === 'DOCUMENT_INCOMPLETE_DOSSIER') {
          msg = 'Hồ sơ chưa hoàn thiện (bắt buộc có trích yếu và tệp đính kèm chính DOCX/PDF).'
        } else if (errorCode === 'APPROVER_NOT_ELIGIBLE') {
          msg = serverMsg || 'Cán bộ được chọn không có thẩm quyền phê duyệt văn bản thuộc đơn vị này theo quy định phân nhiệm.'
        } else if (typeof serverMsg === 'string' && serverMsg.includes('phân vào khoa/phòng')) {
          msg = `Lỗi phân nhiệm đơn vị: ${serverMsg}. Vui lòng liên hệ Quản trị viên để bổ nhiệm chức danh tại đơn vị trong mục Quản trị hệ thống.`
        }
        setError(msg)
      } else {
        setError('Đã xảy ra lỗi kết nối. Vui lòng thử lại sau.')
      }
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 bg-ink/50 flex items-center justify-center p-4">
      <div className="bg-canvas border border-rule rounded-sm p-6 max-w-lg w-full space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-sm bg-brand/5 border border-brand/30 flex items-center justify-center text-brand">
              <svg className="w-4 h-4 text-brand" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
              </svg>
            </div>
            <div>
              <h2 className="font-display font-bold text-ink text-base">Trình duyệt văn bản</h2>
              <p className="text-dim text-xs mt-0.5">
                {selectedRoute === 'REVIEW'
                  ? 'Chuyển trạng thái sang Đang thẩm định (IN_REVIEW)'
                  : selectedRoute === 'LEADER_APPROVAL'
                    ? 'Trình thẳng Lãnh đạo phê duyệt (PENDING_APPROVAL)'
                    : 'Chuyển vào Hàng chờ Văn thư cấp số (APPROVED)'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="px-2 py-0.5 rounded-sm border border-rule text-dim hover:text-ink hover:bg-surface text-xs font-medium cursor-pointer transition-colors"
          >
            Đóng
          </button>
        </div>

        {/* Cảnh báo thiếu tệp PDF */}
        {!hasPdf ? (
          <AlertBanner variant="warn" title="Văn bản chưa có tệp định dạng PDF">
            <div className="space-y-2.5 mt-1">
              <p className="leading-relaxed">
                Hệ thống yêu cầu bắt buộc tệp chính phải là định dạng <strong>PDF (.pdf)</strong> để cán bộ vẽ con dấu ký nháy và ký số điện tử.
              </p>
              <div className="pt-2 border-t border-rule flex items-center justify-between gap-2 flex-wrap">
                <span className="text-[11px] text-dim">Tải lên tệp PDF ngay để trình duyệt:</span>
                <label className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-warn hover:bg-warn/90 text-white rounded-sm font-medium cursor-pointer transition-colors">
                  <span>{uploadingPdf ? 'Đang tải...' : 'Chọn tệp PDF (.pdf)'}</span>
                  <input
                    type="file"
                    accept=".pdf"
                    disabled={uploadingPdf}
                    onChange={handleQuickUploadPdf}
                    className="hidden"
                  />
                </label>
              </div>
            </div>
          </AlertBanner>
        ) : (
          <AlertBanner variant="ok">
            Hồ sơ đã có tệp PDF chính, đủ điều kiện thực hiện ký nháy và ký số.
          </AlertBanner>
        )}

        {uploadSuccessMsg && (
          <AlertBanner variant="ok">{uploadSuccessMsg}</AlertBanner>
        )}

        {!hasContentOrAttachment && (
          <AlertBanner variant="bad">
            Văn bản chưa có nội dung chi tiết hoặc tệp đính kèm. Bạn vẫn có thể đính kèm tệp PDF ở trên.
          </AlertBanner>
        )}

        {!hasSummary && (
          <div className="p-3 rounded-sm bg-surface border border-warn/30 space-y-1.5">
            <label className="text-xs font-semibold text-ink flex items-center justify-between">
              <span>Bổ sung trích yếu văn bản</span>
              <span className="text-warn text-[11px] font-normal">* Bắt buộc khi trình duyệt</span>
            </label>
            <textarea
              rows={2}
              value={summaryInput}
              onChange={(e) => setSummaryInput(e.target.value)}
              placeholder="Nhập tóm tắt trích yếu nội dung văn bản (hệ thống sẽ tự động lưu và gửi duyệt)..."
              className="w-full bg-canvas border border-rule focus:border-brand rounded-sm p-2.5 text-xs text-ink placeholder:text-faint"
            />
          </div>
        )}

        <div className="p-3 rounded-sm bg-surface border border-rule space-y-1">
          <div className="text-faint text-[11px] font-semibold">Tên văn bản</div>
          <div className="text-ink text-xs font-medium line-clamp-2">{documentTitle}</div>
        </div>

        {loading ? (
          <div className="py-8 text-center text-faint text-xs">Đang kiểm tra hồ sơ và tải tùy chọn tuyến duyệt...</div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Chọn người nhận duyệt / tuyến xử lý */}
            <div>
              <label className="block text-dim text-xs mb-1.5 font-medium">
                Người nhận duyệt / Tuyến xử lý <span className="text-bad">*</span>
              </label>

              {approvalGroups.length > 0 ? (
                <div className="space-y-1.5">
                  <select
                    required
                    value={selectedTarget}
                    onChange={(e) => {
                      const val = e.target.value
                      setSelectedTarget(val)
                      const [routeStr, idStr] = val.split(':')
                      if (routeStr) {
                        setSelectedRoute(routeStr as SubmissionRoute)
                        setSelectedApproverId(idStr ? Number(idStr) : '')
                      }
                    }}
                    className="w-full bg-canvas border border-rule rounded-sm px-3 py-2 text-ink text-xs focus:border-brand cursor-pointer"
                  >
                    <option value="">-- Chọn cán bộ / tuyến gửi duyệt --</option>
                    {approvalGroups.map((grp) => (
                      <optgroup key={grp.group} label={grp.group}>
                        {grp.choices.map((c) => (
                          <option key={c.value} value={c.value}>
                            {c.label}
                          </option>
                        ))}
                      </optgroup>
                    ))}
                  </select>

                  <p className="text-[11px] text-faint">
                    {selectedRoute === 'REVIEW'
                      ? 'Cán bộ thẩm định sẽ kiểm tra thể thức và vẽ con dấu ký nháy điện tử lên tệp PDF.'
                      : selectedRoute === 'LEADER_APPROVAL'
                        ? 'Lãnh đạo sẽ xem xét toàn diện nội dung, phê duyệt và ký số điện tử.'
                        : 'Văn bản sẽ chuyển thẳng vào Hàng chờ Văn thư để tiếp nhận và cấp số.'}
                  </p>
                </div>
              ) : (
                <AlertBanner variant="warn" title="Không tìm thấy cán bộ có thẩm quyền phê duyệt từ máy chủ.">
                  Đơn vị của văn bản chưa có cán bộ được bổ nhiệm chức danh phù hợp (Trưởng/Phó khoa/phòng hoặc Ban Giám hiệu) trong hệ thống. Vui lòng liên hệ Quản trị viên để bổ nhiệm chức vụ.
                </AlertBanner>
              )}
            </div>

            <div>
              <label className="block text-dim text-xs mb-1 font-medium">
                Ghi chú / Ý kiến trình ký <span className="text-bad">*</span>
              </label>
              <textarea
                required
                rows={2}
                value={submitNote}
                onChange={(e) => setSubmitNote(e.target.value)}
                placeholder="Ví dụ: Kính gửi Lãnh đạo xem xét và phê duyệt dự thảo quy chế..."
                className="w-full bg-canvas border border-rule rounded-sm px-3 py-2 text-ink text-xs focus:border-brand resize-y"
              />
            </div>

            {error && (
              <AlertBanner variant="bad">{error}</AlertBanner>
            )}

            <div className="flex gap-2 pt-2 justify-end">
              <button
                type="button"
                onClick={onClose}
                disabled={submitting}
                className="bg-surface border border-rule hover:bg-surface-dim text-dim text-xs font-medium px-4 py-2 rounded-sm transition-colors cursor-pointer"
              >
                Hủy
              </button>
              <button
                type="submit"
                disabled={submitting || !selectedTarget || (!isQueueMode && !selectedApproverId) || !hasPdf}
                className="bg-brand hover:bg-brand-dim text-white text-xs font-medium px-5 py-2 rounded-sm disabled:opacity-40 transition-colors cursor-pointer disabled:cursor-not-allowed"
                title={!hasPdf ? 'Bắt buộc tải lên tệp PDF trước khi gửi duyệt' : 'Gửi trình duyệt'}
              >
                {submitting ? 'Đang gửi...' : 'Gửi trình duyệt'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  )
}
