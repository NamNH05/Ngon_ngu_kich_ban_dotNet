// Modal xác nhận thao tác xử lý luồng: ký nháy, phê duyệt, cấp số, phát hành, yêu cầu sửa, từ chối
import { useEffect, useState } from 'react'
import documentsApi from '../../api/documents.api'
import documentBooksApi from '../../api/documentBooks.api'
import type { DocumentItem, OrgNode } from '../../api/types'
import { DOCUMENT_STATUS_LABELS, getDocumentStatus } from '../../constants/documentStatuses'
import { emitDocumentChange } from '../../utils/documentEvents'
import { usePermissions } from '../../hooks/usePermissions'
import InitialSignTab from './InitialSignTab'
import PublishSignTab from './PublishSignTab'
import LeaderApproveTab from './LeaderApproveTab'
import AlertBanner from '../common/AlertBanner'

export interface WorkflowDoc extends DocumentItem {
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

export interface WorkflowActionModalProps {
  modalData: { id: string | number; act: string } | null
  docs: WorkflowDoc[]
  mode?: 'initial_sign' | 'approve' | 'sign' | 'publish'
  isPublishMode: boolean
  availableBooks: Array<{ id: number | string; bookName?: string; name?: string; numberPattern?: string }>
  orgNodes: OrgNode[]
  onClose: () => void
  onSuccess: (targetId: string | number, act: string, successMessage: string, assignedNum?: string) => void
  onViewPdf?: (id: string | number) => void
}

export default function WorkflowActionModal({
  modalData,
  docs,
  mode,
  isPublishMode,
  availableBooks,
  orgNodes,
  onClose,
  onSuccess,
  onViewPdf,
}: WorkflowActionModalProps) {
  const permissions = usePermissions()
  const [comment, setComment] = useState('')
  const [leadershipInstruction, setLeadershipInstruction] = useState('')
  const [assignedOrgNodeId, setAssignedOrgNodeId] = useState<number | undefined>(undefined)
  const [selectedBookId, setSelectedBookId] = useState<string>('')
  const [officialNumber, setOfficialNumber] = useState<string>('')
  const [issueDate, setIssueDate] = useState(new Date().toISOString().slice(0, 10))
  const [effectiveDate, setEffectiveDate] = useState(new Date().toISOString().slice(0, 10))
  const [modalDocDetails, setModalDocDetails] = useState<Record<string, unknown> | null>(null)
  const [handoverLeaders, setHandoverLeaders] = useState<Array<{ userId: number; fullName: string; positionName: string }>>([])
  const [selectedLeaderId, setSelectedLeaderId] = useState<number | undefined>(undefined)
  const [isPublicToAll, setIsPublicToAll] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!modalData) return

    const { id, act } = modalData
    setError('')
    setHandoverLeaders([])
    setSelectedLeaderId(undefined)
    const doc = docs.find((d) => String(d.id) === String(id))
    const defaultOrgId = doc?.issuingOrgId || doc?.orgNodeId
    setAssignedOrgNodeId(defaultOrgId ? Number(defaultOrgId) : undefined)
    setLeadershipInstruction(act === 'approve' ? (mode === 'initial_sign' ? '' : 'Đồng ý phê duyệt văn bản theo quy định.') : '')
    setComment(
      act === 'initial_sign'
        ? 'Đã rà soát thể thức văn bản hành chính theo quy định.'
        : act === 'approve' && mode === 'initial_sign'
        ? 'Đã thẩm định và ký nháy thể thức, kính trình Lãnh đạo phê duyệt.'
        : ''
    )
    const existingNum = (doc?.officialNumber as string) || ((doc as Record<string, unknown>)?.documentNumber as string) || ''
    setOfficialNumber(existingNum)
    setIssueDate(new Date().toISOString().slice(0, 10))
    setEffectiveDate(new Date().toISOString().slice(0, 10))

    // Khi chuyển tiếp Lãnh đạo từ bước Thẩm định (mode === 'initial_sign'), tải danh sách Ban Giám hiệu hợp lệ
    if (mode === 'initial_sign' && act === 'approve') {
      documentsApi
        .handoverOptions(id)
        .then((res) => {
          const approvers = res?.approvers || []
          setHandoverLeaders(approvers)
          if (approvers.length > 0) {
            setSelectedLeaderId(approvers[0].userId)
          }
        })
        .catch(() => {
          setHandoverLeaders([])
        })
    }

    // Tải thông tin chi tiết tệp đính kèm và văn bản cho Modal
    setModalDocDetails(null)
    documentsApi
      .details(id)
      .then((full: unknown) => {
        const raw = full as Record<string, unknown> | undefined
        const d = (raw?.document || raw) as Record<string, unknown> | undefined
        if (d) {
          setModalDocDetails(d)
          const foundNum = (d.officialNumber || d.documentNumber) as string | undefined
          if (foundNum && isPublishMode) {
            setOfficialNumber(foundNum)
          }
        }
      })
      .catch(() => {
        // Fallback: details could not be loaded
      })

    if (isPublishMode && (act === 'publish' || act === 'assign_number' || act === 'approve') && availableBooks.length > 0) {
      const docTypeId = doc?.documentTypeId
      const docTypeName = doc?.documentTypeName || doc?.type || doc?.documentTypeCd
      const docOrgId = doc?.issuingOrgId || doc?.issuingOrgNodeId || doc?.orgNodeId

      const exactMatch = availableBooks.find((b) => {
        const raw = b as Record<string, unknown>
        const typeMatch =
          (docTypeId && raw.documentTypeId && Number(raw.documentTypeId) === Number(docTypeId)) ||
          (docTypeName && raw.documentTypeName && String(raw.documentTypeName).trim().toLowerCase() === String(docTypeName).trim().toLowerCase())
        const orgMatch = docOrgId && raw.orgNodeId && Number(raw.orgNodeId) === Number(docOrgId)
        return Boolean(typeMatch && orgMatch)
      })

      const schoolLevelMatch = availableBooks.find((b) => {
        const raw = b as Record<string, unknown>
        const typeMatch =
          (docTypeId && raw.documentTypeId && Number(raw.documentTypeId) === Number(docTypeId)) ||
          (docTypeName && raw.documentTypeName && String(raw.documentTypeName).trim().toLowerCase() === String(docTypeName).trim().toLowerCase())
        return Boolean(typeMatch && (Number(raw.bookLevel) === 1 || !raw.orgNodeId))
      })

      const typeOnlyMatch = availableBooks.find((b) => {
        const raw = b as Record<string, unknown>
        return Boolean(
          (docTypeId && raw.documentTypeId && Number(raw.documentTypeId) === Number(docTypeId)) ||
          (docTypeName && raw.documentTypeName && String(raw.documentTypeName).trim().toLowerCase() === String(docTypeName).trim().toLowerCase())
        )
      })

      const matched = exactMatch || schoolLevelMatch || typeOnlyMatch
      setSelectedBookId(matched ? String(matched.id) : String(availableBooks[0].id))
    }
  }, [modalData, docs, mode, isPublishMode, availableBooks])

  if (!modalData) return null

  const targetDoc = docs.find((d) => String(d.id) === String(modalData.id))

  const confirmAction = async () => {
    if (!modalData) return
    const trimmedComment = comment.trim()
    if ((modalData.act === 'reject' || modalData.act === 'revision') && !trimmedComment) {
      setError('Vui lòng nhập ý kiến / lý do yêu cầu xử lý.')
      return
    }
    setSubmitting(true)
    setError('')
    try {
      const fallbackComment = trimmedComment || (modalData.act === 'approve' || modalData.act === 'publish' ? 'Đồng ý phê duyệt' : 'Từ chối phê duyệt')
      const targetId = !isNaN(Number(modalData.id)) && Number(modalData.id) > 0 ? Number(modalData.id) : modalData.id

      // Pre-validate document status to avoid transition errors
      if (targetDoc) {
        const curStatus = getDocumentStatus(targetDoc)
        const validStatuses = [
          'SUBMITTED',
          'IN_REVIEW',
          'LEADER_REVIEW',
          'WAITING_APPROVAL',
          'WAITING_APPROVE',
          'CHO_DUYET',
          'CHO_PHE_DUYET',
          'PENDING_APPROVAL',
          'PENDING_REVIEW',
        ]
        if (mode === 'approve' && !validStatuses.includes(curStatus)) {
          setError(`Trạng thái văn bản hiện tại (${DOCUMENT_STATUS_LABELS[curStatus] || curStatus}) không cho phép thao tác này.`)
          setSubmitting(false)
          return
        }
      }

      if (modalData.act === 'assign_number') {
        if (!selectedBookId) {
          setError('Vui lòng chọn Sổ văn bản để cấp số.')
          setSubmitting(false)
          return
        }
        const assignRes = await documentBooksApi.assignNumber({
          bookId: Number(selectedBookId),
          documentId: targetId,
          effectiveDate: effectiveDate || new Date().toISOString().slice(0, 10),
        })
        const resData = assignRes as unknown as Record<string, unknown>
        const assignedNum = String(
          resData?.documentNumber ||
          resData?.officialNumber ||
          (resData?.data as Record<string, unknown>)?.documentNumber ||
          (resData?.data as Record<string, unknown>)?.officialNumber ||
          ''
        )
        const successMsg = `Đã cấp số thành công cho văn bản! Số hiệu chính thức: ${assignedNum || 'Đã vào sổ'}.`
        emitDocumentChange()
        onSuccess(targetId, 'assign_number', successMsg, assignedNum)
        onClose()
        return
      } else if (modalData.act === 'publish' || (modalData.act === 'approve' && isPublishMode)) {
        const existingNum =
          (modalDocDetails?.officialNumber as string) ||
          ((modalDocDetails as Record<string, unknown>)?.documentNumber as string) ||
          (targetDoc?.officialNumber as string) ||
          ((targetDoc as Record<string, unknown>)?.documentNumber as string) ||
          officialNumber.trim() ||
          ''
        if (!selectedBookId && !existingNum) {
          setError('Vui lòng chọn Sổ văn bản để cấp số và phát hành chính thức.')
          setSubmitting(false)
          return
        }
        if (new Date(effectiveDate) < new Date(issueDate)) {
          setError('Ngày hiệu lực không được trước ngày ban hành.')
          setSubmitting(false)
          return
        }

        // Ký số điện tử PKI & Ban hành (API sign-and-publish - POST /documents/{id}/workflow/sign-and-publish)
        const signRes = await documentsApi.signAndPublish(targetId, {
          bookId: selectedBookId ? Number(selectedBookId) : undefined,
          officialNumber: existingNum || undefined,
          issueDate,
          effectiveDate,
          isPublicToAll,
          comment: fallbackComment || 'Phê duyệt ký số điện tử ban hành chính thức',
        })
        const signData = signRes as unknown as Record<string, unknown>
        const finalNum = (signData?.officialNumber as string) || existingNum || ''
        const successMsg = `Đã niêm phong ký số PKI và phát hành văn bản chính thức thành công! Số hiệu: ${finalNum || 'Đã cấp số'}.`

        emitDocumentChange()
        onSuccess(targetId, modalData.act, successMsg, finalNum)
        onClose()
        return
      }

      let request: Promise<unknown>
      if (modalData.act === 'approve') {
        const targetOrgId = assignedOrgNodeId || targetDoc?.issuingOrgId || targetDoc?.orgNodeId || undefined
        request = documentsApi.workflowApprove(targetId, {
          comment: fallbackComment,
          leadershipInstruction: leadershipInstruction.trim() || undefined,
          ...(targetOrgId ? { assignedOrgNodeId: targetOrgId } : {}),
          ...(mode === 'initial_sign' && selectedLeaderId ? { nextApproverUserId: selectedLeaderId } : {}),
        })
      } else if (modalData.act === 'initial_sign') {
        await documentsApi.initialSign(targetId, { comment: fallbackComment || 'Đã ký nháy thể thức' })
        emitDocumentChange()
        onSuccess(targetId, modalData.act, 'Đã ký nháy thể thức thành công! Văn bản đã được chuyển tiếp sang hàng đợi chờ Lãnh đạo phê duyệt.')
        onClose()
        return
      } else if (modalData.act === 'revision') {
        request = documentsApi.requestRevision(targetId, { comment: fallbackComment })
      } else {
        request = documentsApi.workflowReject(targetId, { comment: fallbackComment })
      }

      await request
      let msg = ''
      if (modalData.act === 'approve') {
        msg = 'Đã phê duyệt văn bản thành công! Văn bản đã được chuyển sang bộ phận Văn thư để vào sổ, cấp số và phát hành.'
      } else if (modalData.act === 'revision') {
        msg = 'Đã yêu cầu chỉnh sửa lại dự thảo.'
      } else if (modalData.act === 'reject') {
        msg = 'Đã từ chối phê duyệt văn bản.'
      }
      emitDocumentChange()
      onSuccess(targetId, modalData.act, msg)
      onClose()
    } catch (err: unknown) {
      const targetId = modalData.id
      const axiosErr = err as {
        response?: {
          status?: number
          data?: { code?: string; message?: string; errorCode?: string }
        }
      }
      const resp = axiosErr.response
      const status = resp?.status
      const errorCode = resp?.data?.code || resp?.data?.errorCode
      const msg = resp?.data?.message || (err as Error)?.message

      if (errorCode === 'DOCUMENT_PDF_NOT_FOUND' || msg?.toLowerCase().includes('không tìm thấy bản pdf')) {
        const numText = (targetDoc?.officialNumber as string) || (modalDocDetails?.officialNumber as string) || 'đầy đủ'
        setError(
          `Lỗi chưa có tệp PDF ký số (DOCUMENT_PDF_NOT_FOUND):\n` +
          `Văn bản đã được cấp số hiệu (${numText}), nhưng chưa được Lãnh đạo thực hiện Ký số điện tử PKI niêm phong (chưa có tệp PDF chính thức officialFilePath).\n\n` +
          `Hướng dẫn: Thao tác Ký số phát hành bắt buộc phải do Lãnh đạo có thẩm quyền (Hiệu trưởng ht.nguyen - vai trò LEADER/ADMIN) đăng nhập để thực hiện Ký số phát hành (sign-and-publish).`
        )
      } else if (status === 400) {
        if (msg?.toLowerCase().includes('đã thực hiện ký') || msg?.toLowerCase().includes('ký đè')) {
          setError(`Cảnh báo: Bạn đã thực hiện ký nháy trên tài liệu này rồi, không được phép ký đè lần 2!`)
        } else if (errorCode === 'DOCUMENT_BOOK_CLOSED' || msg?.toLowerCase().includes('đã đóng')) {
          setError(`Lỗi Sổ văn bản: Sổ văn bản đã đóng, không thể cấp số hoặc phát hành (DOCUMENT_BOOK_CLOSED). Vui lòng chọn sổ khác hoặc mở lại sổ.`)
        } else if (errorCode === 'DOCUMENT_BOOK_TYPE_MISMATCH' || msg?.toLowerCase().includes('không khớp')) {
          setError(`Lỗi Sổ văn bản: ${msg || 'Loại văn bản không khớp với loại của sổ văn bản. Vui lòng chọn sổ có cùng loại văn bản.'}`)
        } else if (errorCode === 'DOCUMENT_PRIMARY_FILE_MISSING') {
          setError(`Lỗi thiếu tệp đính kèm: Văn bản chưa có tệp đính kèm nào để ký. Vui lòng tải lên tệp PDF đính kèm trước khi ký.`)
        } else if (msg?.toLowerCase().includes('định dạng pdf') || msg?.toLowerCase().includes('không phải pdf') || errorCode === 'FILE_INVALID_FORMAT') {
          setError(`Lỗi định dạng tệp: ${msg || 'Ký nháy / Ký số yêu cầu tệp đính kèm chính phải là định dạng PDF.'}`)
        } else {
          setError(`Lỗi 400 (${errorCode || 'WORKFLOW_TRANSITION_NOT_ALLOWED'}): ${msg || 'Trạng thái văn bản không phù hợp với thao tác chuyển bước này trong Workflow Engine.'}`)
        }
      } else if (status === 409 || errorCode === 'DOCUMENT_NUMBER_ALREADY_EXISTS' || errorCode === 'CONFLICT') {
        setError(`Lỗi trùng số hiệu (409 Conflict): ${msg || 'Số hiệu văn bản đã tồn tại trên một văn bản khác trong hệ thống. Vui lòng kiểm tra lại.'}`)
      } else if (status === 403) {
        const assignedId = modalDocDetails?.approverUserId || modalDocDetails?.reviewerId || (targetDoc as Record<string, unknown>)?.approverUserId || 'N/A'
        const currentId = permissions.user?.id || 'N/A'
        const currentRole = permissions.user?.role || 'N/A'
        const docAuthor = targetDoc?.author || (targetDoc as Record<string, unknown>)?.createdBy || 'N/A'
        const docStatus = targetDoc?.status || 'N/A'

        if (errorCode === 'UNAUTHORIZED_WORKFLOW_ACTION' || msg?.toLowerCase().includes('quyền thực hiện')) {
          if (modalData.act === 'publish' || (modalData.act === 'approve' && isPublishMode)) {
            setError(
              `Lỗi 403 (UNAUTHORIZED_WORKFLOW_ACTION) khi Ký số & Phát hành:\n` +
              `Backend từ chối do tài khoản hiện tại không có quyền DOCUMENT_SIGN_OFFICIAL trên văn bản này.\n\n` +
              `Nguyên nhân kỹ thuật từ Backend Workflow Engine:\n` +
              `1. Quyền Ký phát hành (DOCUMENT_SIGN_OFFICIAL) trong hệ thống chỉ được cấp duy nhất cho chức vụ Hiệu trưởng (mã: 'HT').\n` +
              `2. Tài khoản hiện tại (${permissions.user?.username}) cần phải có bản ghi Bổ nhiệm chức vụ 'HT' (Hiệu trưởng) đang còn hiệu lực tại đơn vị cấp Trường (nút gốc).\n` +
              `   Lưu ý: Nếu tài khoản đang được bổ nhiệm là 'CV' (Chuyên viên) hoặc chức vụ khác, Backend sẽ chặn lại.\n` +
              `3. Người ký cũng phải trùng khớp với Cán bộ ký được chỉ định trên văn bản (document.signer).\n\n` +
              `Cách khắc phục: Vào menu "Quản trị hệ thống" → "Quản lý tài khoản" → Tìm User "${permissions.user?.username}" → Bổ nhiệm chức vụ "Hiệu trưởng (HT)" tại đơn vị Trường.`
            )
          } else {
            setError(
              `Lỗi 403 (UNAUTHORIZED_WORKFLOW_ACTION):\n` +
              `${msg || 'Bạn không có quyền thực hiện hành động này trên văn bản.'}\n\n` +
              `Thông tin đối soát thực tế từ hệ thống:\n` +
              `• Văn bản: #${targetId} (Trạng thái: ${docStatus}, Người tạo: ${docAuthor})\n` +
              `• Người duyệt được giao (Assigned Approver): User #${assignedId}\n` +
              `• Tài khoản đang đăng nhập: ${permissions.user?.username} (User #${currentId}, Role: ${currentRole})\n\n` +
              `Lưu ý: Nếu văn bản này được chỉ định cho Cán bộ khác, vui lòng đăng nhập đúng tài khoản được chỉ định để xử lý.`
            )
          }
        } else if (errorCode === 'PROFILE_INCOMPLETE' || msg?.toLowerCase().includes('hồ sơ')) {
          setError(`Lỗi 403 (PROFILE_INCOMPLETE): Hồ sơ cán bộ chưa được hoàn thiện. Vui lòng cập nhật thông tin cá nhân tại trang Hồ sơ.`)
        } else {
          setError(`Lỗi 403 (Forbidden): Bạn không có quyền truy cập khi thực hiện hành động này.`)
        }
      } else if (status === 500) {
        if (msg?.toLowerCase().includes('keystore') || msg?.toLowerCase().includes('.p12') || msg?.toLowerCase().includes('root ca')) {
          setError(`Lỗi chứng thư số PKI (Keystore / Root CA): ${msg}. Nguyên nhân do Backend chưa khởi tạo Root CA hoặc chưa có tệp chứng thư số của người dùng trong /app/uploads/keystores. Vui lòng chạy script './scripts/init-ca.sh' (hoặc init-ca.ps1) trong container backend để khởi tạo Root CA.`)
        } else if (errorCode === 'STORAGE_ERROR' || msg?.toLowerCase().includes('lưu trữ') || msg?.toLowerCase().includes('tải nội dung')) {
          setError(`Lỗi lưu trữ tệp (STORAGE_ERROR): ${msg || 'Không thể tải nội dung tệp PDF đính kèm từ hệ thống lưu trữ (Telegram/Local Storage). Vui lòng thử lại sau.'}`)
        } else if (errorCode === 'SIGNATURE_PROCESS_ERROR' || msg?.toLowerCase().includes('ký')) {
          setError(`Lỗi ký số (SIGNATURE_PROCESS_ERROR): ${msg || 'Không thể thực hiện đóng dấu ký nháy hoặc niêm phong chứng thư số.'}`)
        } else {
          setError(`Lỗi 500 (Internal Server Error): Máy chủ Backend gặp lỗi nội bộ khi xử lý duyệt/từ chối. ${msg ? `Chi tiết: ${msg}` : 'Nguyên nhân có thể do cấu hình hệ thống hoặc trạng thái dữ liệu không hợp lệ.'}`)
        }
      } else {
        setError(msg ? `${msg}` : 'Xử lý thất bại. Vui lòng kiểm tra lại quyền hạn hoặc trạng thái văn bản.')
      }
    } finally {
      setSubmitting(false)
    }
  }

  const actionTitle = {
    initial_sign: 'ký nháy thể thức văn bản',
    assign_number: 'cấp số vào sổ văn bản',
    publish: (() => {
      const hasNum = Boolean(targetDoc?.officialNumber || (targetDoc as Record<string, unknown>)?.documentNumber)
      return hasNum ? 'ký số và phát hành chính thức' : 'cấp số và phát hành chính thức'
    })(),
    approve: mode === 'initial_sign' ? 'chuyển tiếp Lãnh đạo phê duyệt' : 'phê duyệt văn bản Lãnh đạo',
    revision: 'yêu cầu chỉnh sửa lại dự thảo',
    reject: 'từ chối phê duyệt',
  }[modalData.act] || 'xử lý văn bản'

  const signerName = permissions.user?.fullName || permissions.user?.username || 'Cán bộ thẩm định'
  const signerRole =
    permissions.user?.role === 'REVIEWER'
      ? 'Cán bộ Thẩm định thể thức'
      : permissions.user?.role === 'LEADER'
      ? 'Lãnh đạo Ban Giám hiệu'
      : permissions.user?.role === 'ADMIN'
      ? 'Quản trị viên'
      : 'Chuyên viên thẩm định'

  return (
    <div className="fixed inset-0 bg-ink/50 flex items-center justify-center z-50 p-4">
      <div className="bg-canvas border border-rule rounded-sm w-full max-w-lg p-5 space-y-3.5 max-h-[90vh] overflow-y-auto">
        <h3 className="font-display font-semibold text-ink text-base">
          Xác nhận {actionTitle}
        </h3>

        {/* Cảnh báo tác giả hoặc phân quyền */}
        {(() => {
          const currentUsername = permissions.user?.username?.trim().toLowerCase()
          const authorUsername = String(targetDoc?.author || (targetDoc as Record<string, unknown>)?.createdBy || '').trim().toLowerCase()
          const isAuthor = Boolean(currentUsername && authorUsername && currentUsername === authorUsername)
          const isSystemAdmin = permissions.user?.role === 'SYSTEM_ADMIN' || permissions.user?.role === 'ADMIN'

          if (isAuthor) {
            return (
              <AlertBanner
                variant="warn"
                title={`Cảnh báo: Bạn đang là Tác giả (${targetDoc?.author}) của dự thảo này`}
              >
                Theo quy định hành chính và nguyên tắc phân tách trách nhiệm (Four-Eyes Principle), tác giả không được phép tự phê duyệt hoặc ký phát hành văn bản của chính mình. Vui lòng đăng nhập bằng tài khoản thẩm định/lãnh đạo khác để xử lý.
              </AlertBanner>
            )
          }

          if (isSystemAdmin && (modalData.act === 'initial_sign' || modalData.act === 'approve' || modalData.act === 'publish')) {
            return (
              <AlertBanner
                variant="info"
                title={`Lưu ý phân quyền Quản trị viên (${permissions.user?.role})`}
              >
                Tài khoản Quản trị hệ thống là tài khoản kỹ thuật. Quy trình văn bản hành chính nhà nước yêu cầu đúng vai trò thẩm quyền: <strong>REVIEWER</strong> (Ký nháy thể thức), <strong>LEADER</strong> (Phê duyệt nội dung / Ký ban hành) hoặc <strong>CLERK</strong> (Văn thư cấp số).
              </AlertBanner>
            )
          }

          const assignedApproverId = Number(
            modalDocDetails?.approverUserId ||
            modalDocDetails?.reviewerId ||
            modalDocDetails?.assignedUserId ||
            (targetDoc as Record<string, unknown>)?.approverUserId ||
            (targetDoc as Record<string, unknown>)?.reviewerId ||
            0
          )
          const currentUserId = Number(permissions.user?.id || 0)
          if (assignedApproverId > 0 && currentUserId > 0 && assignedApproverId !== currentUserId) {
            return (
              <AlertBanner
                variant="warn"
                title="Lưu ý người duyệt được phân công (Assigned Approver)"
              >
                Văn bản này được chỉ định cho Cán bộ có <strong>Mã User #{assignedApproverId}</strong> ({String(modalDocDetails?.approverFullName || modalDocDetails?.reviewerName || 'Cán bộ chỉ định')}). Bạn đang đăng nhập tài khoản <strong>#{currentUserId} ({permissions.user?.username})</strong>. Nếu Backend phân quyền theo người duyệt đích danh, thao tác này sẽ bị từ chối với mã lỗi UNAUTHORIZED_WORKFLOW_ACTION.
              </AlertBanner>
            )
          }

          return null
        })()}

        {/* Form Ký nháy thể thức */}
        {modalData.act === 'initial_sign' && (
          <InitialSignTab
            targetDoc={targetDoc}
            modalDocDetails={modalDocDetails}
            signerName={signerName}
            signerRole={signerRole}
            onViewPdf={onViewPdf}
            modalDataId={modalData.id}
          />
        )}

        {/* Form Cấp số hoặc Phát hành */}
        {(modalData.act === 'assign_number' || modalData.act === 'publish' || (modalData.act === 'approve' && isPublishMode)) && (
          <PublishSignTab
            act={modalData.act}
            targetDoc={targetDoc}
            availableBooks={availableBooks}
            selectedBookId={selectedBookId}
            setSelectedBookId={setSelectedBookId}
            officialNumber={officialNumber}
            setOfficialNumber={setOfficialNumber}
            issueDate={issueDate}
            setIssueDate={setIssueDate}
            effectiveDate={effectiveDate}
            setEffectiveDate={setEffectiveDate}
            isPublicToAll={isPublicToAll}
            setIsPublicToAll={setIsPublicToAll}
          />
        )}

        {/* Form Phê duyệt Lãnh đạo */}
        {mode === 'approve' && modalData.act === 'approve' && (
          <LeaderApproveTab
            leadershipInstruction={leadershipInstruction}
            setLeadershipInstruction={setLeadershipInstruction}
            assignedOrgNodeId={assignedOrgNodeId}
            setAssignedOrgNodeId={setAssignedOrgNodeId}
            orgNodes={orgNodes}
          />
        )}

        {/* Lựa chọn Lãnh đạo nhận bàn giao khi Chuyển tiếp Lãnh đạo */}
        {mode === 'initial_sign' && modalData.act === 'approve' && (
          <div className="space-y-1.5 p-3 bg-surface border border-rule rounded-sm">
            <label className="block text-dim text-[11px] font-medium">
              Chỉ định Lãnh đạo nhận bàn giao phê duyệt (Ban Giám hiệu) {handoverLeaders.length > 1 && <span className="text-bad">*</span>}
            </label>
            {handoverLeaders.length > 0 ? (
              <select
                value={selectedLeaderId ?? ''}
                onChange={(e) => setSelectedLeaderId(e.target.value ? Number(e.target.value) : undefined)}
                className="w-full bg-canvas border border-rule rounded-sm px-3 py-1.5 text-xs text-ink focus:border-brand cursor-pointer font-medium"
              >
                {handoverLeaders.map((ldr) => (
                  <option key={ldr.userId} value={ldr.userId}>
                    {ldr.fullName} ({ldr.positionName})
                  </option>
                ))}
              </select>
            ) : (
              <p className="text-[11px] text-faint">
                Hệ thống sẽ tự động phân giải tuyến bàn giao đến Ban Giám hiệu theo cơ cấu tổ chức trường.
              </p>
            )}
          </div>
        )}

        <div>
          <label className="block text-dim text-xs mb-1 font-medium">
            {modalData.act === 'reject'
              ? 'Lý do từ chối phê duyệt *'
              : modalData.act === 'revision'
                ? 'Nội dung / Ý kiến yêu cầu chỉnh sửa *'
                : modalData.act === 'assign_number'
                ? 'Ghi chú vào sổ (Tùy chọn)'
                : 'Ý kiến phê duyệt / Nhận xét / Lời phê'}
          </label>
          <textarea
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            placeholder={
              modalData.act === 'reject'
                ? 'Nhập lý do từ chối văn bản...'
                : modalData.act === 'revision'
                  ? 'Nhập chi tiết các nội dung cần sửa đổi, bổ sung...'
                  : modalData.act === 'assign_number'
                  ? 'Nhập ghi chú khi vào sổ cấp số (nếu có)...'
                  : 'Nhập ý kiến phê duyệt...'
            }
            rows={2}
            className="w-full bg-canvas border border-rule rounded-sm px-3 py-2 text-xs text-ink focus:border-brand resize-y"
          />
        </div>

        {error && (
          <AlertBanner variant="bad">
            <div className="whitespace-pre-wrap">{error}</div>
          </AlertBanner>
        )}

        <div className="flex gap-2 justify-end pt-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 bg-surface border border-rule hover:bg-surface-dim text-dim text-xs rounded-sm cursor-pointer"
          >
            Hủy
          </button>
          <button
            type="button"
            disabled={submitting}
            onClick={confirmAction}
            className="bg-brand hover:bg-brand-dim text-white text-xs font-medium px-5 py-2 rounded-sm cursor-pointer disabled:opacity-50"
          >
            {submitting
              ? 'Đang xử lý...'
              : modalData.act === 'publish' || (modalData.act === 'approve' && isPublishMode)
              ? 'Ký số PKI & Ban hành'
              : modalData.act === 'assign_number'
              ? 'Cấp số vào sổ'
              : 'Xác nhận'}
          </button>
        </div>
      </div>
    </div>
  )
}
