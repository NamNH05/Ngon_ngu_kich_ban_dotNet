// Trang chi tiết hồ sơ văn bản với bố cục 2/3 nội dung và 1/3 metadata/lịch sử
import { useCallback, useEffect, useState, type ChangeEvent, type FormEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ROUTES } from '../../constants/routes'
import documentsApi from '../../api/documents.api'
import type { AttachmentItem as Attachment, TimelineItem as EventItem } from '../../api/types'
import SubmitApprovalModal from '../../components/documents/SubmitApprovalModal'
import RecallApprovalModal from '../../components/documents/RecallApprovalModal'
import VersionCompareModal from '../../components/documents/VersionCompareModal'
import SignatureVerificationModal from '../../components/documents/SignatureVerificationModal'
import RevokeDocumentModal from '../../components/documents/RevokeDocumentModal'
import DocumentFilePreviewModal from '../../components/documents/DocumentFilePreviewModal'
import DocumentEditDraftModal from '../../components/documents/DocumentEditDraftModal'
import DocumentAttachmentsSection from '../../components/documents/DocumentAttachmentsSection'
import DocumentVersionsSection from '../../components/documents/DocumentVersionsSection'
import ConfirmModal from '../../components/common/ConfirmModal'
import AlertBanner from '../../components/common/AlertBanner'
import { toast } from '../../components/common/toast'
import {
  DocumentRevisionBanner,
  LeaderInstructionBanner,
  DocumentSidebarSection,
  DocumentWorkflowLogs,
  type ApproverItem,
  type IntegrityItem,
} from '../../components/documents/DocumentWorkflowSection'
import { emitDocumentChange } from '../../utils/documentEvents'
import { DOCUMENT_STATUS_LABELS, getAvailableDocumentActions, getDocumentStatus } from '../../constants/documentStatuses'
import { usePermissions } from '../../hooks/usePermissions'

interface DocumentDetailData {
  id?: string | number
  title?: string
  ref?: string
  draftCode?: string
  status?: string
  statusDescription?: string
  summary?: string
  documentTypeName?: string
  type?: string
  issuingOrgNodeName?: string
  unit?: string
  creatorFullName?: string
  drafterFullName?: string
  author?: string
  currentVersion?: number
  attachments?: Attachment[]
  officialNumber?: string
  [key: string]: unknown
}

interface VersionItem {
  id?: string | number
  versionNumber?: number
  title?: string
  changeSummary?: string
  createdDate?: string
  [key: string]: unknown
}

export default function DocumentDetailPage() {
  const { id = '' } = useParams()
  const navigate = useNavigate()
  const permissions = usePermissions()
  const [document, setDocument] = useState<DocumentDetailData | null>(null)
  const [versions, setVersions] = useState<VersionItem[]>([])
  const [approvers, setApprovers] = useState<ApproverItem[]>([])
  const [timeline, setTimeline] = useState<EventItem[]>([])
  const [workflowLogs, setWorkflowLogs] = useState<EventItem[]>([])
  const [integrity, setIntegrity] = useState<IntegrityItem | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [showSubmitModal, setShowSubmitModal] = useState(false)
  const [showRecallModal, setShowRecallModal] = useState(false)
  const [compareModal, setCompareModal] = useState<{ from: number; to: number } | null>(null)
  const [showSignatureModal, setShowSignatureModal] = useState(false)
  const [showRevokeModal, setShowRevokeModal] = useState(false)
  const [deleteAttachmentId, setDeleteAttachmentId] = useState<string | number | null>(null)
  const [confirmDeleteDraft, setConfirmDeleteDraft] = useState(false)
  const [confirmLoading, setConfirmLoading] = useState(false)
  const [previewModal, setPreviewModal] = useState<{
    attachment: Attachment
    isOpen: boolean
    available: boolean
    type: 'pdf' | 'image' | 'text' | 'unsupported' | 'loading'
    url?: string | null
    notice?: string
    text?: string
    loading: boolean
  } | null>(null)

  // Edit draft modal states
  const [showEditModal, setShowEditModal] = useState(false)
  const [editTitle, setEditTitle] = useState('')
  const [editSummary, setEditSummary] = useState('')
  const [editContent, setEditContent] = useState('')
  const [editChangeSummary, setEditChangeSummary] = useState('')
  const [editSaving, setEditSaving] = useState(false)

  const load = useCallback(async () => {
    if (!id || id === 'undefined' || id === 'null') {
      setError('Mã văn bản không hợp lệ.')
      setLoading(false)
      return
    }
    setLoading(true)
    setError('')
    try {
      const detail = await documentsApi.details(id).catch(() => null)
      if (!detail) {
        setError('Không tìm thấy thông tin văn bản.')
        return
      }
      setDocument(detail as unknown as DocumentDetailData)

      const detailStatus = getDocumentStatus(detail)
      const isPublicStatus = ['PUBLISHED', 'REVOKED'].includes(detailStatus)

      const [versionRes, approverRes, timelineRes, logRes, verifyRes] = await Promise.allSettled([
        isPublicStatus ? Promise.resolve([]) : documentsApi.versions(id),
        isPublicStatus ? Promise.resolve([]) : documentsApi.eligibleApprovers(id),
        documentsApi.timeline(id),
        isPublicStatus ? Promise.resolve([]) : documentsApi.workflowLogs(id),
        documentsApi.verifySignatures(id).catch(() => documentsApi.verifyIntegrity(id).catch(() => null)),
      ])

      if (versionRes.status === 'fulfilled') {
        const val = versionRes.value as { content?: VersionItem[] } | VersionItem[] | undefined
        setVersions(Array.isArray(val) ? val : val?.content ?? [])
      }
      if (approverRes.status === 'fulfilled') {
        const val = approverRes.value as { content?: ApproverItem[] } | ApproverItem[] | undefined
        setApprovers(Array.isArray(val) ? val : val?.content ?? [])
      }
      if (timelineRes.status === 'fulfilled') {
        const val = timelineRes.value as { content?: EventItem[] } | EventItem[] | undefined
        setTimeline(Array.isArray(val) ? val : val?.content ?? [])
      }
      if (logRes.status === 'fulfilled') {
        const val = logRes.value as { content?: EventItem[]; items?: EventItem[] } | EventItem[] | undefined
        setWorkflowLogs(Array.isArray(val) ? val : val?.content ?? val?.items ?? [])
      }
      if (verifyRes.status === 'fulfilled' && verifyRes.value) {
        const v = verifyRes.value as unknown as Record<string, unknown>
        const isOverallValid = v.overallStatus === 'VALID' || v.valid === true
        setIntegrity({
          valid: isOverallValid,
          verified: Boolean(v.overallStatus || v.valid !== undefined),
          overallStatus: (v.overallStatus as string) || (v.valid ? 'VALID' : 'INVALID'),
          summaryMessage: (v.summaryMessage as string) || (v.overallStatusDesc as string) || '',
        })
      }
    } catch {
      setError('Không thể tải chi tiết văn bản.')
    } finally {
      setLoading(false)
    }
  }, [id])

  useEffect(() => { void load() }, [load])

  const openEditModal = () => {
    setEditTitle(document?.title || '')
    setEditSummary(document?.summary || '')
    setEditContent((document?.content as string) || '')
    setEditChangeSummary('Chỉnh sửa theo ý kiến yêu cầu của người duyệt')
    setShowEditModal(true)
  }

  const handleSaveEdit = async (e: FormEvent) => {
    e.preventDefault()
    if (!editTitle.trim()) {
      setMessage('Tiêu đề văn bản không được để trống.')
      return
    }
    if (!editSummary.trim()) {
      setMessage('Trích yếu văn bản không được để trống.')
      return
    }
    setEditSaving(true)
    try {
      await documentsApi.update(id, {
        title: editTitle.trim(),
        summary: editSummary.trim(),
        content: editContent,
        changeSummary: editChangeSummary.trim() || undefined,
        saveNewVersion: true,
      })
      setShowEditModal(false)
      setMessage('Đã cập nhật dự thảo văn bản thành công!')
      await load()
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message
      setMessage(msg || 'Không thể lưu chỉnh sửa dự thảo.')
    } finally {
      setEditSaving(false)
    }
  }

  const downloadDocument = async () => {
    try {
      if (document?.status === 'PUBLISHED') {
        const blob = await documentsApi.download(id)
        const url = URL.createObjectURL(blob)
        const link = window.document.createElement('a')
        link.href = url
        link.download = `${document?.officialNumber || document?.title || id}.pdf`
        link.click()
        URL.revokeObjectURL(url)
        return
      }

      const mainAttachment = attachments.find((a) => a.isMainDocument) || attachments[0]
      if (mainAttachment) {
        await downloadAttachment(mainAttachment)
        return
      }

      setMessage('Văn bản này chưa có tệp đính kèm hoặc file PDF chính thức để tải xuống.')
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message
      setMessage(msg || 'Không thể tải văn bản. Vui lòng thử lại sau.')
    }
  }

  const uploadAttachment = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (!file) return

    const ext = file.name.split('.').pop()?.toLowerCase()
    if (ext !== 'docx' && ext !== 'pdf') {
      setMessage('Hệ thống chỉ chấp nhận tệp định dạng .docx hoặc .pdf.')
      event.target.value = ''
      return
    }

    if (file.size > 25 * 1024 * 1024) {
      setMessage('Dung lượng tệp vượt quá giới hạn cho phép (tối đa 25MB).')
      event.target.value = ''
      return
    }

    const isPdf = ext === 'pdf'
    const hasMainDoc = attachments.some((a) => a.isMainDocument)
    const isMain = !hasMainDoc || isPdf
    try {
      await documentsApi.uploadAttachment(id, file, isMain)
      await load()
      setMessage(`Đã tải lên tệp "${file.name}" thành công!${isMain ? ' (Được đặt làm tệp chính)' : ''}`)
    } catch (err: unknown) {
      const resp = (err as { response?: { status?: number; data?: { message?: string; errorCode?: string } } })?.response
      const msg = resp?.data?.message
      const code = resp?.data?.errorCode
      const status = resp?.status
      if (code === 'DOCUMENT_INVALID_STATUS' || msg?.toLowerCase?.().includes('trạng thái') || msg?.toLowerCase?.().includes('status')) {
        setMessage(`Lỗi 400 (${code || 'DOCUMENT_INVALID_STATUS'}): ${msg || 'Không thể đính kèm tệp do văn bản không ở trạng thái Dự thảo, Bị từ chối hoặc Yêu cầu chỉnh sửa.'}`)
      } else {
        setMessage(msg ? `Lỗi ${status || 400}${code ? ` [${code}]` : ''}: ${msg}` : 'Tải tệp đính kèm thất bại.')
      }
    }
    event.target.value = ''
  }

  const downloadAttachment = async (attachment: Attachment) => {
    try {
      const blob = await documentsApi.downloadAttachment(id, attachment.id)
      const url = URL.createObjectURL(blob)
      const link = window.document.createElement('a')
      link.href = url
      link.download = attachment.originalFileName ?? `attachment-${attachment.id}.${attachment.fileExtension || 'docx'}`
      link.click()
      URL.revokeObjectURL(url)
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message
      setMessage(msg || 'Không thể tải tệp đính kèm.')
    }
  }

  // Mở hộp thoại xác nhận xóa tệp đính kèm
  const deleteAttachment = (attachmentId: string | number) => {
    setDeleteAttachmentId(attachmentId)
  }

  // Thực thi xóa tệp đính kèm sau khi người dùng xác nhận
  const confirmDeleteAttachment = async () => {
    if (!deleteAttachmentId) return
    setConfirmLoading(true)
    try {
      await documentsApi.deleteAttachment(id, deleteAttachmentId)
      await load()
      const msg = 'Đã xóa tệp đính kèm thành công.'
      setMessage(msg)
      toast.success(msg)
      setDeleteAttachmentId(null)
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message || 'Không thể xóa tệp đính kèm (văn bản đã gửi duyệt hoặc không có quyền).'
      setMessage(msg)
      toast.error(msg)
    } finally {
      setConfirmLoading(false)
    }
  }

  const isOfficeOrUnsupportedFormat = (ext: string = '', mime: string = '') => {
    const officeAndUnsupportedExts = [
      'docx', 'doc', 'dot', 'dotx', 'docm', 'dotm',
      'pptx', 'ppt', 'pptm', 'pot', 'potx', 'pps', 'ppsx',
      'xlsx', 'xls', 'xlsm', 'xlsb', 'xlt', 'xltx',
      'odt', 'ods', 'odp', 'ott', 'ots', 'otp', 'rtf',
      'zip', 'rar', '7z', 'tar', 'gz', 'bz2', 'xz', 'cab', 'iso',
      'exe', 'bin', 'dll', 'dmg', 'apk', 'msi', 'dat', 'bat', 'cmd', 'sh',
      'psd', 'ai', 'eps', 'sketch', 'cad', 'dwg', 'dxf',
    ]
    const cleanExt = ext.toLowerCase().replace(/^\./, '')
    if (officeAndUnsupportedExts.includes(cleanExt)) return true
    if (
      mime.includes('word') ||
      mime.includes('officedocument') ||
      mime.includes('msword') ||
      mime.includes('sheet') ||
      mime.includes('excel') ||
      mime.includes('presentation') ||
      mime.includes('powerpoint') ||
      mime.includes('zip') ||
      (mime.includes('octet-stream') && !['png', 'jpg', 'jpeg', 'gif', 'webp', 'svg', 'pdf', 'txt'].includes(cleanExt))
    ) {
      return true
    }
    return false
  }

  const handlePreviewAttachment = async (file: Attachment) => {
    const rawExt = file.fileExtension || file.originalFileName?.split('.').pop() || ''
    const ext = rawExt.toLowerCase().replace(/^\./, '')

    if (isOfficeOrUnsupportedFormat(ext)) {
      setPreviewModal({
        attachment: file,
        isOpen: true,
        available: false,
        type: 'unsupported',
        notice: `Định dạng tệp ${ext ? ext.toUpperCase() : 'DOCX'} (tài liệu Office) không hỗ trợ hiển thị trực tiếp trên trình duyệt. Vui lòng tải xuống tệp để xem toàn bộ nội dung.`,
        url: null,
        loading: false,
      })
      return
    }

    setPreviewModal({
      attachment: file,
      isOpen: true,
      available: false,
      type: 'loading',
      notice: '',
      url: null,
      loading: true,
    })

    try {
      const rawData = await documentsApi.downloadAttachment(id, file.id)
      const blob = rawData instanceof Blob ? rawData : new Blob([rawData as BlobPart])
      const mime = blob.type.toLowerCase()
      const url = URL.createObjectURL(blob)

      if (ext === 'pdf' || mime.includes('pdf')) {
        setPreviewModal({
          attachment: file,
          isOpen: true,
          available: true,
          type: 'pdf',
          url,
          loading: false,
        })
      } else if (mime.startsWith('image/') || ['png', 'jpg', 'jpeg', 'gif', 'webp', 'svg'].includes(ext)) {
        setPreviewModal({
          attachment: file,
          isOpen: true,
          available: true,
          type: 'image',
          url,
          loading: false,
        })
      } else if (mime.includes('text') || ['txt', 'json', 'csv', 'md', 'log'].includes(ext)) {
        const text = await blob.text()
        setPreviewModal({
          attachment: file,
          isOpen: true,
          available: true,
          type: 'text',
          text: text.slice(0, 8000),
          url,
          loading: false,
        })
      } else {
        setPreviewModal({
          attachment: file,
          isOpen: true,
          available: false,
          type: 'unsupported',
          notice: `Định dạng tệp (${ext ? ext.toUpperCase() : 'nhị phân'}) chưa được hỗ trợ xem trước trên trình duyệt.`,
          url: null,
          loading: false,
        })
      }
    } catch {
      setPreviewModal({
        attachment: file,
        isOpen: true,
        available: false,
        type: 'unsupported',
        notice: 'Không thể nạp dữ liệu từ máy chủ lưu trữ hoặc tệp tin bị lỗi.',
        url: null,
        loading: false,
      })
    }
  }

  // Dọn dẹp URL blob khi unmount để tránh rò rỉ bộ nhớ
  useEffect(() => {
    return () => {
      if (previewModal?.url) {
        URL.revokeObjectURL(previewModal.url)
      }
    }
  }, [previewModal?.url])

  const closePreviewModal = () => {
    if (previewModal?.url) {
      URL.revokeObjectURL(previewModal.url)
    }
    setPreviewModal(null)
  }

  const compare = (versionNumber?: number) => {
    if (!versionNumber) return
    const current = document?.currentVersion ?? versionNumber
    const target = versionNumber === current && versions.length > 1 ? (versions[1]?.versionNumber ?? 1) : versionNumber
    setCompareModal({ from: target, to: current })
  }

  const restore = async (versionNumber?: number) => {
    if (!versionNumber) return
    try {
      await documentsApi.restoreVersion(id, versionNumber)
      await load()
      setMessage(`Đã khôi phục phiên bản ${versionNumber}.`)
    } catch {
      setMessage('Không thể khôi phục phiên bản.')
    }
  }

  // Mở hộp thoại xác nhận xóa dự thảo
  const handleDeleteDraft = () => {
    setConfirmDeleteDraft(true)
  }

  // Thực thi xóa dự thảo và điều hướng về danh sách văn bản
  const executeDeleteDraft = async () => {
    setConfirmLoading(true)
    try {
      await documentsApi.delete(id)
      toast.success('Đã xóa dự thảo văn bản thành công.')
      setConfirmDeleteDraft(false)
      navigate('/van-ban')
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message || 'Không thể xóa dự thảo văn bản.'
      setMessage(msg)
      toast.error(msg)
    } finally {
      setConfirmLoading(false)
    }
  }

  if (loading) {
    return (
      <div className="p-6 space-y-4">
        <div className="bg-canvas border border-rule rounded-sm p-8 text-center text-faint text-xs">
          Đang tải chi tiết văn bản #{id}...
        </div>
      </div>
    )
  }
  if (error || !document) return <div className="p-6 text-bad text-xs">{error || 'Không tìm thấy văn bản.'}</div>

  const attachments = (document.attachments ?? []) as Attachment[]
  const documentStatus = getDocumentStatus(document)
  const isPublicDoc = ['PUBLISHED', 'REVOKED'].includes(documentStatus)
  const documentActions = getAvailableDocumentActions(documentStatus, permissions.role)
  const isDraftStatus = documentActions.includes('submit')
  const isSubmittedStatus = documentActions.includes('recall')
  const isReviewStatus = documentActions.some((action) => ['approve', 'revision', 'reject', 'initialSign', 'publish'].includes(action))

  // Trích xuất thông tin lý do yêu cầu chỉnh sửa / từ chối mới nhất
  const revisionInfo = (() => {
    if (documentStatus !== 'NEEDS_REVISION' && documentStatus !== 'REJECTED') return null
    const merged = [...workflowLogs, ...timeline].filter(Boolean)
    merged.sort((a, b) => {
      const getMs = (item: EventItem): number => {
        const val = item.createdDate || item.timestamp || item.createdAt || item.performedAt
        if (!val) return 0
        const time = new Date(val).getTime()
        return Number.isNaN(time) ? 0 : time
      }
      return getMs(b) - getMs(a)
    })
    const targetAction = documentStatus === 'NEEDS_REVISION' ? 'REQUEST_REVISION' : 'REJECT'
    const found = merged.find(
      (item) =>
        (item.action === targetAction ||
          item.toStatus === documentStatus ||
          (item.action === 'REQUEST_REVISION' && documentStatus === 'NEEDS_REVISION') ||
          (item.action === 'REJECT' && documentStatus === 'REJECTED')) &&
        Boolean(item.comment || item.leadershipInstruction)
    ) || merged.find(
      (item) => item.action === targetAction || item.toStatus === documentStatus
    )

    if (!found) {
      const rawDoc = document as Record<string, unknown>
      const directComment = (rawDoc.comment || rawDoc.revisionReason || rawDoc.rejectReason) as string | undefined
      if (directComment) {
        return {
          comment: directComment,
          leadershipInstruction: '',
          actor: 'Người phê duyệt',
          time: '',
        }
      }
      return {
        comment: documentStatus === 'NEEDS_REVISION'
          ? 'Văn bản đã được cấp phê duyệt yêu cầu chỉnh sửa hoàn thiện lại.'
          : 'Văn bản đã bị từ chối phê duyệt.',
        leadershipInstruction: '',
        actor: 'Người phê duyệt',
        time: '',
      }
    }
    return {
      comment: (found.comment as string) || (found.description as string) || '',
      leadershipInstruction: (found.leadershipInstruction as string) || '',
      actor: (found.actorUsername || found.actorName || found.userName || found.performedBy || 'Người phê duyệt') as string,
      time: (found.createdDate || found.timestamp || found.createdAt || found.performedAt || '') as string,
    }
  })()

  // Bút phê Lãnh đạo khi đã được phê duyệt
  const leaderInstructionItem = workflowLogs.find(
    (l) => Boolean(l.leadershipInstruction) || (l.action === 'LEADER_APPROVE' && Boolean(l.comment))
  )

  return (
    <div className="p-6 space-y-4">
      <div>
        <button
          onClick={() => navigate(-1)}
          className="inline-flex items-center gap-1.5 text-dim hover:text-ink text-xs font-medium cursor-pointer transition-colors mb-2"
        >
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M10 19l-7-7m0 0l7-7m-7 7h18" />
          </svg>
          Quay lại
        </button>
      </div>

      <div className="flex items-start justify-between gap-3 flex-wrap">
        <div>
          <h1 className="font-display font-bold text-ink text-lg">{document.title}</h1>
          <p className="text-dim text-xs mt-1 tabular-nums">
            {document.draftCode ?? document.ref ?? `Mã: ${id}`} · {document.statusDescription ?? DOCUMENT_STATUS_LABELS[documentStatus]}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {documentActions.includes('edit') && permissions.canEdit(document) && (
            <button
              type="button"
              onClick={openEditModal}
              className="bg-brand/5 hover:bg-brand/10 border border-brand/30 text-brand text-xs px-3.5 py-2 rounded-sm font-medium transition-colors cursor-pointer flex items-center gap-1.5"
              title="Chỉnh sửa nội dung dự thảo"
            >
              <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
              </svg>
              Chỉnh sửa dự thảo
            </button>
          )}

          {isDraftStatus && permissions.canEdit(document) && (
            <button
              type="button"
              onClick={() => setShowSubmitModal(true)}
              className="bg-brand hover:bg-brand-dim text-white text-xs px-3.5 py-2 rounded-sm font-medium transition-colors cursor-pointer"
            >
              Trình duyệt
            </button>
          )}

          {isSubmittedStatus && permissions.canRecall(document) && (
            <button
              type="button"
              onClick={() => setShowRecallModal(true)}
              className="bg-warn hover:bg-warn/90 text-white text-xs px-3.5 py-2 rounded-sm font-medium transition-colors cursor-pointer"
            >
              Thu hồi duyệt
            </button>
          )}

          {documentActions.includes('delete') && permissions.canDelete(document) && (
            <button
              type="button"
              onClick={() => void handleDeleteDraft()}
              className="bg-bad/5 hover:bg-bad/10 text-bad border border-bad/30 text-xs px-3.5 py-2 rounded-sm font-medium transition-colors cursor-pointer"
            >
              Xóa dự thảo
            </button>
          )}

          {['APPROVED', 'PENDING_SIGN', 'ISSUED'].includes(documentStatus) && permissions.canPublishDocument ? (
            <Link
              to={ROUTES.phatHanh}
              className="bg-ok hover:bg-ok-dim text-white text-xs px-3.5 py-2 rounded-sm font-medium transition-colors flex items-center gap-1.5"
              title="Đi đến bàn Cấp số & Phát hành để ký số PKI và ban hành văn bản này"
            >
              <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
              </svg>
              Phát hành văn bản
            </Link>
          ) : ['PENDING_APPROVAL', 'INITIAL_SIGNED', 'LEADER_REVIEW'].includes(documentStatus) && permissions.canApproveDocument ? (
            <Link
              to={ROUTES.duyet}
              className="bg-ok hover:bg-ok-dim text-white text-xs px-3.5 py-2 rounded-sm font-medium transition-colors flex items-center gap-1.5"
              title="Đi đến bàn Phê duyệt văn bản"
            >
              Phê duyệt văn bản
            </Link>
          ) : isReviewStatus && (permissions.canInitialSign || permissions.canApproveDocument || permissions.canSignAndPublish) ? (
            <Link
              to={`/documents/${id}/workflow-actions`}
              className="bg-ok hover:bg-ok-dim text-white text-xs px-3.5 py-2 rounded-sm font-medium transition-colors flex items-center gap-1.5"
            >
              Xử lý / Phê duyệt
            </Link>
          ) : (
            <Link to={`/documents/${id}/workflow-actions`} className="bg-surface border border-rule text-ink text-xs px-3 py-2 rounded-sm hover:border-brand">
              Luồng xử lý
            </Link>
          )}
          <button type="button" onClick={() => void downloadDocument()} className="bg-surface border border-rule text-ink text-xs px-3 py-2 rounded-sm cursor-pointer hover:border-brand">
            Tải văn bản
          </button>
          {documentStatus === 'PUBLISHED' && (
            <button
              type="button"
              onClick={() => setShowSignatureModal(true)}
              className="bg-brand/5 hover:bg-brand/10 text-brand border border-brand/30 text-xs px-3.5 py-2 rounded-sm font-medium transition-colors cursor-pointer flex items-center gap-1.5"
              title="Kiểm định 7 tiêu chí an toàn Chữ ký số PDF (DevSecOps)"
            >
              <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
              </svg>
              Kiểm định chữ ký số
            </button>
          )}
          {documentStatus === 'PUBLISHED' && (permissions.canApproveDocument || permissions.canManageSystem) && (
            <button
              type="button"
              onClick={() => setShowRevokeModal(true)}
              className="bg-bad/5 hover:bg-bad/10 text-bad border border-bad/30 text-xs px-3.5 py-2 rounded-sm font-medium transition-colors cursor-pointer flex items-center gap-1.5"
              title="Thu hồi văn bản đã ban hành"
            >
              <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M18.364 18.364A9 9 0 005.636 5.636m12.728 12.728A9 9 0 015.636 5.636m12.728 12.728L5.636 5.636" />
              </svg>
              Thu hồi văn bản
            </button>
          )}
        </div>
      </div>

      {message && (
        <AlertBanner variant="info" onClose={() => setMessage('')}>
          {message}
        </AlertBanner>
      )}

      {/* Banner Yêu cầu chỉnh sửa / Bị từ chối */}
      <DocumentRevisionBanner
        revisionInfo={revisionInfo}
        documentStatus={documentStatus}
        canEdit={permissions.canEdit(document)}
        canRecall={permissions.canRecall(document)}
        onEdit={openEditModal}
        onSubmit={() => setShowSubmitModal(true)}
        onRecall={() => setShowRecallModal(true)}
      />

      {/* Bút phê chỉ đạo của Lãnh đạo khi đã được phê duyệt */}
      {!revisionInfo && <LeaderInstructionBanner leaderInstructionItem={leaderInstructionItem} />}

      {/* Lưới bất đối xứng 2/3 nội dung & tệp đính kèm — 1/3 metadata & lịch sử luân chuyển */}
      <div className="grid grid-cols-1 lg:grid-cols-3 border border-rule rounded-sm bg-canvas">
        <section className="lg:col-span-2 p-5 space-y-4 border-b lg:border-b-0 lg:border-r border-rule">
          <div>
            <h2 className="text-ink text-sm font-semibold mb-2">Thông tin văn bản</h2>
            <p className="text-dim text-xs leading-6">{document.summary || 'Chưa có tóm tắt.'}</p>
          </div>
          <div className="grid grid-cols-2 gap-3">
            {[
              ['Loại văn bản', document.documentTypeName ?? document.type],
              ['Đơn vị ban hành', document.issuingOrgNodeName ?? document.unit],
              ['Người soạn thảo', document.drafterFullName ?? document.creatorFullName ?? document.author],
              ['Phiên bản hiện tại', document.currentVersion ?? '-'],
            ].map(([label, value]) => (
              <div key={label} className="bg-surface border border-rule rounded-sm p-3">
                <div className="text-faint text-[11px] font-medium">{label}</div>
                <div className="text-ink text-xs mt-1 tabular-nums">{value ?? '-'}</div>
              </div>
            ))}
          </div>

          {!isPublicDoc && (
            <DocumentVersionsSection
              versions={versions}
              onCompare={compare}
              onRestore={(v) => void restore(v)}
            />
          )}

          <DocumentAttachmentsSection
            attachments={attachments}
            documentStatus={documentStatus}
            onUpload={uploadAttachment}
            onPreview={(file) => void handlePreviewAttachment(file)}
            onDownload={(file) => void downloadAttachment(file)}
            onDelete={deleteAttachment}
          />
        </section>

        <div className="p-5">
          <DocumentSidebarSection
            approvers={approvers}
            integrity={integrity}
            timeline={timeline}
            documentStatus={documentStatus}
            isPublicDoc={isPublicDoc}
            onVerifySignature={() => setShowSignatureModal(true)}
          />
        </div>
      </div>

      <DocumentWorkflowLogs workflowLogs={workflowLogs} isPublicDoc={isPublicDoc} />

      {showSubmitModal && (
        <SubmitApprovalModal
          documentId={id}
          documentTitle={document.title || `Văn bản #${id}`}
          hasContentOrAttachment={
            Boolean(document.content?.toString().trim()) ||
            Boolean((document as Record<string, unknown>)?.document && ((document as Record<string, unknown>).document as Record<string, unknown>).content?.toString().trim()) ||
            attachments.length > 0
          }
          hasSummary={
            Boolean(document.summary?.toString().trim()) ||
            Boolean((document as Record<string, unknown>)?.document && ((document as Record<string, unknown>).document as Record<string, unknown>).summary?.toString().trim()) ||
            Boolean(versions[0]?.summary?.toString().trim())
          }
          hasPdfAttachment={attachments.some((a) => a.fileExtension?.toLowerCase() === 'pdf' || a.originalFileName?.toLowerCase().endsWith('.pdf'))}
          onClose={() => setShowSubmitModal(false)}
          onSuccess={(msg) => {
            setMessage(msg)
            void load()
          }}
        />
      )}

      {showRecallModal && (
        <RecallApprovalModal
          documentId={id}
          documentTitle={document.title || `Văn bản #${id}`}
          onClose={() => setShowRecallModal(false)}
          onSuccess={(msg) => {
            setMessage(msg)
            void load()
          }}
        />
      )}

      {compareModal && (
        <VersionCompareModal
          documentId={id}
          fromVersion={compareModal.from}
          toVersion={compareModal.to}
          availableVersions={versions}
          onClose={() => setCompareModal(null)}
        />
      )}

      {showSignatureModal && (
        <SignatureVerificationModal
          documentId={id}
          documentTitle={document.title || `Văn bản #${id}`}
          onClose={() => setShowSignatureModal(false)}
        />
      )}

      {showRevokeModal && (
        <RevokeDocumentModal
          documentId={id}
          documentTitle={document.title || `Văn bản #${id}`}
          officialNumber={document.officialNumber as string}
          onClose={() => setShowRevokeModal(false)}
          onSuccess={(msg) => {
            setMessage(msg)
            void load()
            emitDocumentChange()
          }}
        />
      )}

      {/* Modal xem trước tệp đính kèm */}
      <DocumentFilePreviewModal
        previewModal={previewModal}
        onClose={closePreviewModal}
        onDownload={(attachment) => void downloadAttachment(attachment)}
        onSetUnsupported={(notice) => {
          setPreviewModal((prev) =>
            prev
              ? {
                  ...prev,
                  available: false,
                  type: 'unsupported',
                  notice,
                }
              : null
          )
        }}
      />

      {/* Modal Chỉnh Sửa Dự Thảo (Kèm hiển thị yêu cầu chỉnh sửa) */}
      <DocumentEditDraftModal
        isOpen={showEditModal}
        draftCode={document?.draftCode}
        documentId={id}
        revisionInfo={revisionInfo}
        editTitle={editTitle}
        setEditTitle={setEditTitle}
        editSummary={editSummary}
        setEditSummary={setEditSummary}
        editContent={editContent}
        setEditContent={setEditContent}
        editChangeSummary={editChangeSummary}
        setEditChangeSummary={setEditChangeSummary}
        editSaving={editSaving}
        onClose={() => setShowEditModal(false)}
        onSubmit={handleSaveEdit}
      />

      {/* Hộp thoại xác nhận xóa tệp đính kèm */}
      <ConfirmModal
        open={Boolean(deleteAttachmentId)}
        title="Xác nhận xóa tệp đính kèm"
        description="Bạn có chắc chắn muốn xóa tệp đính kèm này không?"
        confirmText="Xóa tệp"
        cancelText="Hủy"
        variant="danger"
        loading={confirmLoading}
        onConfirm={confirmDeleteAttachment}
        onCancel={() => setDeleteAttachmentId(null)}
      />

      {/* Hộp thoại xác nhận xóa dự thảo */}
      <ConfirmModal
        open={confirmDeleteDraft}
        title="Xác nhận xóa dự thảo"
        description={`Bạn có chắc chắn muốn xóa dự thảo "${document?.title || id}" không? Hành động này sẽ xóa dự thảo và toàn bộ tệp liên quan.`}
        confirmText="Xóa"
        cancelText="Hủy"
        variant="danger"
        loading={confirmLoading}
        onConfirm={executeDeleteDraft}
        onCancel={() => setConfirmDeleteDraft(false)}
      />
    </div>
  )
}
