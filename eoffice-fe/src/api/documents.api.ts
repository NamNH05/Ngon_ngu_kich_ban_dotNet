import { api } from './axios'
import type {
  ApiPayload,
  ApiQuery,
  BaseResponse,
  DocumentApproveRequest,
  DocumentCreateRequest,
  DocumentDetailResponse,
  DocumentInitialSignRequest,
  DocumentPublishRequest,
  DocumentRejectRequest,
  DocumentResponse,
  DocumentRevisionRequest,
  DocumentRevokeRequest,
  DocumentSignatureVerifyResponse,
  DocumentUpdateRequest,
  DocumentWorkflowLogResponse,
  DraftOptionsResponse,
  EligibleApproverResponse,
  HandoverOptionsResponse,
  IntegrityVerifyResponse,
  PageResponse,
  RecallApprovalRequest,
  SubmissionOptionsResponse,
  SubmitApprovalRequest,
  VersionCompareResponse,
  WorkflowTimelineResponse,
} from './types'

function normalizeDocumentDetail(raw: Record<string, unknown> | null | undefined): DocumentDetailResponse {
  if (!raw || typeof raw !== 'object') return raw as unknown as DocumentDetailResponse
  const docObj = raw.document && typeof raw.document === 'object' ? (raw.document as Record<string, unknown>) : {}
  const versionsList = Array.isArray(raw.versions) ? (raw.versions as Record<string, unknown>[]) : []
  const latestVersion = versionsList[0] || {}

  const drafterFullName =
    raw.drafterFullName ||
    docObj.drafterFullName ||
    raw.creatorFullName ||
    docObj.creatorFullName ||
    raw.author ||
    ''
  const drafterUsername =
    raw.drafterUsername ||
    docObj.drafterUsername ||
    raw.creatorUsername ||
    docObj.creatorUsername ||
    ''
  const drafterId =
    raw.drafterId ||
    docObj.drafterId ||
    raw.creatorUserId ||
    docObj.creatorUserId ||
    0

  return {
    ...docObj,
    ...raw,
    drafterFullName,
    drafterUsername,
    drafterId,
    // backward compatibility aliases
    creatorFullName: drafterFullName,
    creatorUsername: drafterUsername,
    creatorUserId: drafterId,
    summary: raw.summary || docObj.summary || latestVersion.summary || '',
    content: raw.content || docObj.content || latestVersion.content || '',
    draftCode: raw.draftCode || docObj.draftCode,
    documentTypeName: raw.documentTypeName || docObj.documentTypeName,
    statusDescription: raw.statusDescription || docObj.statusDescription,
  } as unknown as DocumentDetailResponse
}

const BACKEND_DOCUMENT_STATUSES = new Set([
  'DRAFT',
  'IN_REVIEW',
  'PENDING_APPROVAL',
  'PENDING_SIGN',
  'APPROVED',
  'ISSUED',
  'PUBLISHED',
  'NEEDS_REVISION',
  'REJECTED',
  'REVOKED',
])

function normalizeStatusForBackend(status?: unknown): string | undefined {
  if (!status) return undefined
  const s = String(status).trim().toUpperCase()
  if (BACKEND_DOCUMENT_STATUSES.has(s)) {
    return s
  }
  if (
    s === 'WAITING_APPROVAL' ||
    s === 'SUBMITTED' ||
    s === 'PENDING_REVIEW' ||
    s === 'CHO_DUYET' ||
    s === 'REVIEW' ||
    s === 'INITIAL_SIGNED'
  ) {
    return 'IN_REVIEW'
  }
  if (s === 'LEADER_REVIEW' || s === 'CHO_PHE_DUYET' || s === 'PENDING_APPROVE') {
    return 'PENDING_APPROVAL'
  }
  return undefined
}

export const documentsApi = {
  /**
   * Helper sinh URL xem trực tuyến PDF dự thảo hiện tại kèm chữ ký nháy (Cache-Control: no-store)
   */
  getPrimaryPdfUrl: (id: string | number): string => `/api/v1/documents/${id}/files/primary`,

  /**
   * Helper sinh URL xem trực tuyến PDF chính thức đã ký ban hành
   */
  getOfficialPdfUrl: (id: string | number): string => `/api/v1/documents/${id}/files/official`,

  /**
   * 5.8.2: Lấy tùy chọn khởi tạo dự thảo (đơn vị ban hành, cờ bắt buộc chọn đơn vị, cờ mô phỏng admin)
   */
  draftOptions: async (): Promise<DraftOptionsResponse> => {
    const res = await api.get<BaseResponse<DraftOptionsResponse>>('/documents/draft-options')
    return (res.data?.data ?? res.data) as DraftOptionsResponse
  },

  /**
   * 5.8.4: Danh sách dự thảo của người dùng (hỗ trợ phân trang 0-based và tìm kiếm/lọc)
   */
  list: async (params?: ApiQuery): Promise<PageResponse<DocumentResponse>> => {
    const cleanParams: ApiQuery = params ? { ...params } : {}
    const rawStatus = (cleanParams.status || cleanParams.statusCd || '').toString().trim().toUpperCase()

    if (rawStatus === 'PENDING_REVIEW' || rawStatus === 'REVIEW') {
      return await documentsApi.pendingReview(cleanParams)
    }
    if (rawStatus === 'PENDING_SIGN') {
      return await documentsApi.pendingSign(cleanParams)
    }
    if (rawStatus === 'ISSUED') {
      return await documentsApi.pendingPublish(cleanParams)
    }
    if (rawStatus === 'PUBLISHED') {
      const pubList = await documentsApi.published(cleanParams)
      const listData = Array.isArray(pubList) ? pubList : (pubList as { content?: DocumentResponse[] })?.content ?? []
      return {
        content: listData,
        totalElements: listData.length,
        totalPages: 1,
        pageNumber: 0,
        pageSize: listData.length,
      }
    }

    if (cleanParams.status !== undefined) {
      const mapped = normalizeStatusForBackend(cleanParams.status)
      if (mapped) {
        cleanParams.status = mapped
      } else {
        delete cleanParams.status
      }
    }
    if (cleanParams.statusCd !== undefined) {
      delete cleanParams.statusCd
    }

    // Chuẩn hóa 0-based Spring Data
    if (cleanParams.page !== undefined && Number(cleanParams.page) >= 1) {
      cleanParams.page = Math.max(0, Number(cleanParams.page) - 1)
    } else if (cleanParams.page === undefined) {
      cleanParams.page = 0
    }
    if (cleanParams.size !== undefined) {
      cleanParams.size = Math.min(100, Math.max(1, Number(cleanParams.size)))
    }
    delete cleanParams.sortBy
    delete cleanParams.sortDirection

    const res = await api.get<BaseResponse<PageResponse<DocumentResponse>>>('/documents/drafts', { params: cleanParams })
    return (res.data?.data ?? res.data) as PageResponse<DocumentResponse>
  },

  /**
   * Alias cho /documents/drafts
   */
  drafts: async (params?: ApiQuery): Promise<PageResponse<DocumentResponse>> => {
    return documentsApi.list(params)
  },

  /**
   * 5.8.3: Xem chi tiết dự thảo / văn bản đầy đủ kèm attachments và versions
   */
  getById: async (id: string | number): Promise<DocumentDetailResponse> => {
    const res = await api.get<BaseResponse<DocumentDetailResponse>>(`/documents/${id}`)
    const data = (res.data?.data ?? res.data) as unknown as Record<string, unknown>
    return normalizeDocumentDetail(data)
  },

  /**
   * Alias cho getById (tương thích các màn hình cũ)
   */
  details: async (id: string | number): Promise<DocumentDetailResponse> => {
    try {
      return await documentsApi.getById(id)
    } catch (err: unknown) {
      const status = (err as { response?: { status?: number } })?.response?.status
      // Thử endpoint /details nếu là văn bản đã ban hành và người dùng thông thường truy cập
      if (status === 403 || status === 404) {
        try {
          const res = await api.get(`/documents/${id}/details`)
          const data = res.data?.data ?? res.data
          if (data) return normalizeDocumentDetail(data as Record<string, unknown>)
        } catch {
          // ném lỗi gốc
        }
      }
      throw err
    }
  },

  /**
   * 5.8.1: Tạo dự thảo văn bản mới (UC08)
   */
  create: async (payload: DocumentCreateRequest | ApiPayload): Promise<DocumentResponse> => {
    const res = await api.post<BaseResponse<DocumentResponse>>('/documents/drafts', payload)
    return (res.data?.data ?? res.data) as DocumentResponse
  },

  createDraft: async (payload: DocumentCreateRequest | ApiPayload): Promise<DocumentResponse> => {
    return documentsApi.create(payload)
  },

  /**
   * 5.8.5: Chỉnh sửa dự thảo & lưu phiên bản mới (UC10)
   */
  update: async (id: string | number, payload: DocumentUpdateRequest | ApiPayload): Promise<DocumentResponse> => {
    const res = await api.put<BaseResponse<DocumentResponse>>(`/documents/${id}`, payload)
    return (res.data?.data ?? res.data) as DocumentResponse
  },

  /**
   * 5.8.6: Xóa dự thảo văn bản (khi ở DRAFT)
   */
  delete: async (id: string | number): Promise<void> => {
    await api.delete<BaseResponse<void>>(`/documents/${id}`)
  },

  /**
   * 5.8.7: Lịch sử danh sách các phiên bản đã lưu (UC10)
   */
  versions: async (id: string | number) => {
    const res = await api.get(`/documents/${id}/versions`)
    return res.data?.data ?? res.data
  },

  /**
   * 5.8.7: So sánh khác biệt giữa 2 phiên bản (UC10)
   */
  compareVersions: async (id: string | number, fromVersion: number, toVersion: number): Promise<VersionCompareResponse> => {
    const res = await api.get<BaseResponse<VersionCompareResponse>>(`/documents/${id}/versions/compare`, {
      params: { fromVersion, toVersion },
    })
    return (res.data?.data ?? res.data) as VersionCompareResponse
  },

  /**
   * 5.8.7: Khôi phục nội dung về một phiên bản cũ (UC10)
   */
  restoreVersion: async (id: string | number, versionNumber: number): Promise<DocumentResponse> => {
    const res = await api.post<BaseResponse<DocumentResponse>>(`/documents/${id}/versions/${versionNumber}/restore`)
    return (res.data?.data ?? res.data) as DocumentResponse
  },

  /**
   * 5.8.13: Danh sách cán bộ có thẩm quyền duyệt phù hợp (UC11)
   */
  eligibleApprovers: async (id: string | number): Promise<EligibleApproverResponse[]> => {
    const res = await api.get<BaseResponse<EligibleApproverResponse[]>>(`/documents/${id}/eligible-approvers`)
    return (res.data?.data ?? res.data) as EligibleApproverResponse[]
  },

  /**
   * 5.8.14: Thông tin và tùy chọn gửi duyệt lần đầu (chế độ chọn & danh sách tuyến)
   */
  submissionOptions: async (id: string | number): Promise<SubmissionOptionsResponse> => {
    const res = await api.get<BaseResponse<SubmissionOptionsResponse>>(`/documents/${id}/submission-options`)
    return (res.data?.data ?? res.data) as SubmissionOptionsResponse
  },

  /**
   * 5.8.15: Gửi văn bản để duyệt (UC11)
   */
  submitApproval: async (id: string | number, payload: SubmitApprovalRequest | ApiPayload): Promise<DocumentResponse> => {
    const approverUserId = payload?.approverUserId || payload?.reviewerId || payload?.leaderId
    const cleanPayload: Record<string, unknown> = {}
    if (approverUserId) {
      cleanPayload.approverUserId = Number(approverUserId)
    }
    if (payload?.route) {
      cleanPayload.route = payload.route
    }
    const note = (payload?.submitNote || payload?.comment || '').toString().trim()
    if (note) {
      cleanPayload.submitNote = note
    }
    const res = await api.post<BaseResponse<DocumentResponse>>(`/documents/${id}/submit-approval`, cleanPayload)
    return (res.data?.data ?? res.data) as DocumentResponse
  },

  /**
   * 5.8.16: Thu hồi yêu cầu duyệt (Recall Approval - UC11)
   */
  recallApproval: async (id: string | number, payload?: RecallApprovalRequest | ApiPayload): Promise<DocumentResponse> => {
    const anyPayload = payload as Record<string, unknown> | undefined
    const reasonText = (payload?.recallReason || anyPayload?.reason || anyPayload?.comment || '').toString().trim()
    const cleanPayload = reasonText ? { recallReason: reasonText } : {}
    const res = await api.post<BaseResponse<DocumentResponse>>(`/documents/${id}/recall-approval`, cleanPayload)
    return (res.data?.data ?? res.data) as DocumentResponse
  },

  /**
   * 5.8.8: Tải lên tệp đính kèm DOCX/PDF (UC09)
   */
  uploadAttachment: async (id: string | number, file: File, isMain = false) => {
    const formData = new FormData()
    formData.append('file', file)
    formData.append('isMain', String(isMain))
    const res = await api.post(`/documents/${id}/attachments`, formData)
    return res.data?.data ?? res.data
  },

  /**
   * 5.8.9: Tải về tệp đính kèm theo attachmentId
   */
  downloadAttachment: async (id: string | number, attachmentId: string | number): Promise<Blob> => {
    const res = await api.get(`/documents/${id}/attachments/${attachmentId}/download`, {
      responseType: 'blob',
    })
    return res.data
  },

  /**
   * 5.8.10: Xóa tệp đính kèm
   */
  deleteAttachment: async (id: string | number, attachmentId: string | number): Promise<void> => {
    const res = await api.delete(`/documents/${id}/attachments/${attachmentId}`)
    return res.data?.data ?? res.data
  },

  /**
   * 5.8.11: Đọc blob tệp PDF dự thảo chính đang xử lý
   */
  downloadPrimaryPdf: async (id: string | number): Promise<Blob> => {
    const res = await api.get(`/documents/${id}/files/primary`, { responseType: 'blob' })
    return res.data
  },

  /**
   * 5.8.12: Đọc blob tệp PDF chính thức đã ban hành
   */
  downloadOfficialPdf: async (id: string | number): Promise<Blob> => {
    const res = await api.get(`/documents/${id}/files/official`, { responseType: 'blob' })
    return res.data
  },

  /**
   * 5.9.1: Xem lịch sử luồng xử lý văn bản (Workflow Logs)
   */
  workflowLogs: async (id: string | number, params?: ApiQuery): Promise<PageResponse<DocumentWorkflowLogResponse>> => {
    const cleanParams: ApiQuery = {
      page: 0,
      size: 20,
      sort: 'createdDate,asc',
      ...(params || {}),
    }
    if (cleanParams.page !== undefined && Number(cleanParams.page) >= 1) {
      cleanParams.page = Math.max(0, Number(cleanParams.page) - 1)
    }
    const res = await api.get<BaseResponse<PageResponse<DocumentWorkflowLogResponse>>>(`/documents/${id}/workflow-logs`, {
      params: cleanParams,
    })
    return (res.data?.data ?? res.data) as PageResponse<DocumentWorkflowLogResponse>
  },

  /**
   * 5.9.8: Xem Timeline hành trình điều hành & Bút phê lãnh đạo
   */
  timeline: async (id: string | number): Promise<WorkflowTimelineResponse[]> => {
    const res = await api.get<BaseResponse<WorkflowTimelineResponse[]>>(`/documents/${id}/timeline`)
    return (res.data?.data ?? res.data) as WorkflowTimelineResponse[]
  },

  /**
   * 5.9.2: Ký nháy văn bản điện tử lên PDF (UC13) - duy trì IN_REVIEW để ký nối tiếp
   */
  initialSign: async (id: string | number, payload?: DocumentInitialSignRequest | ApiPayload): Promise<DocumentDetailResponse> => {
    const cleanPayload: Record<string, unknown> = {}
    if (payload?.comment) {
      cleanPayload.comment = String(payload.comment).trim()
    }
    const res = await api.post<BaseResponse<DocumentDetailResponse>>(`/documents/${id}/workflow/initial-sign`, cleanPayload)
    const data = (res.data?.data ?? res.data) as unknown as Record<string, unknown>
    return normalizeDocumentDetail(data)
  },

  /**
   * 5.9.2: Lấy danh sách lãnh đạo khả dụng để bàn giao duyệt tiếp khi chuyển cấp (UC13 -> UC12)
   */
  handoverOptions: async (id: string | number): Promise<HandoverOptionsResponse> => {
    const res = await api.get<BaseResponse<HandoverOptionsResponse>>(`/documents/${id}/handover-options`)
    return (res.data?.data ?? res.data) as HandoverOptionsResponse
  },

  /**
   * 5.9.3: Lãnh đạo Phê duyệt văn bản & Bút phê chỉ đạo (UC12)
   */
  workflowApprove: async (id: string | number, payload?: DocumentApproveRequest | ApiPayload): Promise<DocumentDetailResponse> => {
    const cleanPayload: Record<string, unknown> = {
      comment: (payload?.comment as string)?.trim() || 'Đồng ý phê duyệt',
    }
    if (payload?.leadershipInstruction && typeof payload.leadershipInstruction === 'string' && payload.leadershipInstruction.trim()) {
      cleanPayload.leadershipInstruction = payload.leadershipInstruction.trim()
    }
    const orgId = Number(payload?.assignedOrgNodeId)
    if (!isNaN(orgId) && orgId > 0) {
      cleanPayload.assignedOrgNodeId = orgId
    }
    const nextApproverId = Number((payload as Record<string, unknown>)?.nextApproverUserId)
    if (!isNaN(nextApproverId) && nextApproverId > 0) {
      cleanPayload.nextApproverUserId = nextApproverId
    }
    if (payload?.signaturePage !== undefined) cleanPayload.signaturePage = Number(payload.signaturePage)
    if (payload?.signatureX !== undefined) cleanPayload.signatureX = Number(payload.signatureX)
    if (payload?.signatureY !== undefined) cleanPayload.signatureY = Number(payload.signatureY)
    if (payload?.signatureWidth !== undefined) cleanPayload.signatureWidth = Number(payload.signatureWidth)
    if (payload?.signatureHeight !== undefined) cleanPayload.signatureHeight = Number(payload.signatureHeight)

    const res = await api.post<BaseResponse<DocumentDetailResponse>>(`/documents/${id}/workflow/approve`, cleanPayload)
    const data = (res.data?.data ?? res.data) as unknown as Record<string, unknown>
    return normalizeDocumentDetail(data)
  },

  /**
   * 5.9.4: Yêu cầu chỉnh sửa / Trả về hồ sơ (UC12)
   */
  requestRevision: async (id: string | number, payload: DocumentRevisionRequest | ApiPayload): Promise<DocumentDetailResponse> => {
    const cleanPayload = {
      comment: String(payload.comment || '').trim() || 'Cần bổ sung chỉnh sửa nội dung văn bản',
    }
    const res = await api.post<BaseResponse<DocumentDetailResponse>>(`/documents/${id}/workflow/request-revision`, cleanPayload)
    const data = (res.data?.data ?? res.data) as unknown as Record<string, unknown>
    return normalizeDocumentDetail(data)
  },

  /**
   * 5.9.5: Phê duyệt và Ký phát hành chính thức bằng Chữ ký số PKI (UC14)
   */
  signAndPublish: async (id: string | number, payload: DocumentPublishRequest | ApiPayload): Promise<DocumentDetailResponse> => {
    const bookId = Number(payload?.bookId || payload?.documentBookId)

    const toIsoInstant = (val?: unknown): string => {
      if (!val) return new Date().toISOString()
      const s = String(val).trim()
      if (!s) return new Date().toISOString()
      if (s.includes('T') && (s.endsWith('Z') || s.includes('+'))) return s
      const d = new Date(s.includes('T') ? s : `${s}T00:00:00.000Z`)
      return isNaN(d.getTime()) ? new Date().toISOString() : d.toISOString()
    }

    const cleanPayload: Record<string, unknown> = {
      bookId: !isNaN(bookId) && bookId > 0 ? bookId : undefined,
      issueDate: toIsoInstant(payload?.issueDate),
      effectiveDate: toIsoInstant(payload?.effectiveDate),
      comment: (payload?.comment as string)?.trim() || 'Ký duyệt ban hành và chuyển văn thư lưu trữ',
    }
    if (payload?.officialNumber && typeof payload.officialNumber === 'string' && payload.officialNumber.trim()) {
      cleanPayload.officialNumber = payload.officialNumber.trim()
    }
    const pubPayload = payload as (DocumentPublishRequest & ApiPayload) | undefined
    if (pubPayload?.isPublicToAll !== undefined) cleanPayload.isPublicToAll = Boolean(pubPayload.isPublicToAll)
    if (Array.isArray(pubPayload?.recipientOrgIds)) cleanPayload.recipientOrgIds = pubPayload.recipientOrgIds
    if (payload?.signaturePage !== undefined) cleanPayload.signaturePage = Number(payload.signaturePage)
    if (payload?.signatureX !== undefined) cleanPayload.signatureX = Number(payload.signatureX)
    if (payload?.signatureY !== undefined) cleanPayload.signatureY = Number(payload.signatureY)
    if (payload?.signatureWidth !== undefined) cleanPayload.signatureWidth = Number(payload.signatureWidth)
    if (payload?.signatureHeight !== undefined) cleanPayload.signatureHeight = Number(payload.signatureHeight)

    const res = await api.post<BaseResponse<DocumentDetailResponse>>(`/documents/${id}/workflow/sign-and-publish`, cleanPayload)
    const data = (res.data?.data ?? res.data) as unknown as Record<string, unknown>
    return normalizeDocumentDetail(data)
  },

  /**
   * 5.9.6: Từ chối phê duyệt (UC14)
   */
  workflowReject: async (id: string | number, payload: DocumentRejectRequest | ApiPayload): Promise<DocumentDetailResponse> => {
    const cleanPayload = {
      comment: (payload?.comment as string)?.trim() || 'Từ chối phê duyệt văn bản',
    }
    const res = await api.post<BaseResponse<DocumentDetailResponse>>(`/documents/${id}/workflow/reject`, cleanPayload)
    const data = (res.data?.data ?? res.data) as unknown as Record<string, unknown>
    return normalizeDocumentDetail(data)
  },

  /**
   * 5.9.7: Thu hồi văn bản đã ban hành chính thức
   */
  revoke: async (id: string | number, payload: DocumentRevokeRequest | ApiPayload): Promise<DocumentDetailResponse> => {
    const cleanPayload = {
      comment: (payload?.comment as string)?.trim() || 'Thu hồi văn bản đã ban hành',
    }
    const res = await api.post<BaseResponse<DocumentDetailResponse>>(`/documents/${id}/workflow/revoke`, cleanPayload)
    const data = (res.data?.data ?? res.data) as unknown as Record<string, unknown>
    return normalizeDocumentDetail(data)
  },

  /**
   * 5.9.9: Danh sách văn bản tồn đọng theo thời hạn SLA
   */
  pendingReview: async (params?: ApiQuery): Promise<PageResponse<DocumentResponse>> => {
    const cleanParams: ApiQuery = params ? { ...params } : {}
    if (cleanParams.page !== undefined && Number(cleanParams.page) >= 1) {
      cleanParams.page = Math.max(0, Number(cleanParams.page) - 1)
    } else if (cleanParams.page === undefined) {
      cleanParams.page = 0
    }
    if (cleanParams.size !== undefined) {
      cleanParams.size = Math.min(100, Math.max(1, Number(cleanParams.size)))
    }
    const res = await api.get<BaseResponse<PageResponse<DocumentResponse>>>('/documents/pending-review', {
      params: cleanParams,
    })
    return (res.data?.data ?? res.data) as PageResponse<DocumentResponse>
  },

  /**
   * 5.9.10: Hộp thư thẩm định: Văn bản đang giao cho tôi xử lý (Review Inbox)
   */
  reviewInbox: async (params?: ApiQuery): Promise<PageResponse<DocumentResponse>> => {
    const cleanParams: ApiQuery = params ? { ...params } : {}
    if (cleanParams.page !== undefined && Number(cleanParams.page) >= 1) {
      cleanParams.page = Math.max(0, Number(cleanParams.page) - 1)
    } else if (cleanParams.page === undefined) {
      cleanParams.page = 0
    }
    if (cleanParams.size !== undefined) {
      cleanParams.size = Math.min(100, Math.max(1, Number(cleanParams.size)))
    }
    const res = await api.get<BaseResponse<PageResponse<DocumentResponse>>>('/documents/review-inbox', {
      params: cleanParams,
    })
    return (res.data?.data ?? res.data) as PageResponse<DocumentResponse>
  },

  /**
   * 5.9.11: Danh sách văn bản chờ ký số (Pending Sign)
   */
  pendingSign: async (params?: ApiQuery): Promise<PageResponse<DocumentResponse>> => {
    const cleanParams: ApiQuery = params ? { ...params } : {}
    if (cleanParams.page !== undefined && Number(cleanParams.page) >= 1) {
      cleanParams.page = Math.max(0, Number(cleanParams.page) - 1)
    } else if (cleanParams.page === undefined) {
      cleanParams.page = 0
    }
    if (cleanParams.size !== undefined) {
      cleanParams.size = Math.min(100, Math.max(1, Number(cleanParams.size)))
    }
    const res = await api.get<BaseResponse<PageResponse<DocumentResponse>>>('/documents/pending-sign', {
      params: cleanParams,
    })
    return (res.data?.data ?? res.data) as PageResponse<DocumentResponse>
  },

  /**
   * 5.9.12: Danh sách văn bản chờ ban hành & cấp số (Pending Publish)
   */
  pendingPublish: async (params?: ApiQuery): Promise<PageResponse<DocumentResponse>> => {
    const cleanParams: ApiQuery = params ? { ...params } : {}
    if (cleanParams.page !== undefined && Number(cleanParams.page) >= 1) {
      cleanParams.page = Math.max(0, Number(cleanParams.page) - 1)
    } else if (cleanParams.page === undefined) {
      cleanParams.page = 0
    }
    if (cleanParams.size !== undefined) {
      cleanParams.size = Math.min(100, Math.max(1, Number(cleanParams.size)))
    }
    const res = await api.get<BaseResponse<PageResponse<DocumentResponse>>>('/documents/pending-publish', {
      params: cleanParams,
    })
    return (res.data?.data ?? res.data) as PageResponse<DocumentResponse>
  },

  /**
   * 5.9.13: Động cơ Kiểm định 7 tiêu chí An toàn Chữ ký số PDF (Verify Engine)
   */
  verifySignatures: async (id: string | number): Promise<DocumentSignatureVerifyResponse> => {
    const res = await api.get<BaseResponse<DocumentSignatureVerifyResponse>>(`/documents/${id}/signatures/verify`)
    return (res.data?.data ?? res.data) as DocumentSignatureVerifyResponse
  },

  /**
   * @deprecated API publish (POST /documents/{id}/publish) đã bị xóa khỏi backend.
   * Toàn bộ luồng ban hành được chuyển sang Ký số PKI & Ban hành (POST /documents/{id}/workflow/sign-and-publish).
   */
  publish: async (id: string | number, payload?: DocumentPublishRequest | ApiPayload): Promise<DocumentDetailResponse> => {
    return documentsApi.signAndPublish(id, payload || {})
  },

  /**
   * @deprecated Endpoint cũ (Mục 5.10.4). Vui lòng sử dụng verifySignatures (Mục 5.9.13) thay thế để kiểm định 7 tiêu chí chuẩn.
   */
  verifyIntegrity: async (id: string | number): Promise<IntegrityVerifyResponse> => {
    const res = await api.get(`/documents/${id}/verify-integrity`)
    return (res.data?.data ?? res.data) as IntegrityVerifyResponse
  },

  /**
   * 5.11.1: Tra cứu văn bản đã ban hành công khai toàn trường - Endpoint trả JSON trực tiếp
   */
  published: async (params?: ApiQuery): Promise<DocumentResponse[]> => {
    const cleanParams: ApiQuery = params ? { ...params } : {}
    if (cleanParams.bookId && !cleanParams.documentBookId) {
      cleanParams.documentBookId = cleanParams.bookId
      delete cleanParams.bookId
    }
    if (cleanParams.size !== undefined) {
      cleanParams.size = Math.min(100, Math.max(1, Number(cleanParams.size)))
    }
    const res = await api.get('/documents/published', { params: cleanParams })
    const data = res.data?.data ?? res.data
    return (Array.isArray(data) ? data : data?.content || []) as DocumentResponse[]
  },

  /**
   * 5.11.3: Tải tệp PDF văn bản chính thức đã ban hành (Có dấu & Chữ ký số)
   */
  download: async (id: string | number): Promise<Blob> => {
    const res = await api.get(`/documents/${id}/download`, {
      responseType: 'blob',
    })
    return res.data
  },
}

export default documentsApi
