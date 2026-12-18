// Cửa sổ trượt xem nhanh hồ sơ văn bản, bản xem trước tệp và thao tác luồng
import { useCallback, useEffect, useRef, useState, type ChangeEvent } from 'react'
import { Link } from 'react-router-dom'
import documentsApi from '../../api/documents.api'
import type { AttachmentItem as Attachment, TimelineItem } from '../../api/types'
import { DOCUMENT_STATUS_LABELS, getAvailableDocumentActions, getDocumentStatus } from '../../constants/documentStatuses'
import { emitDocumentChange } from '../../utils/documentEvents'
import { usePermissions } from '../../hooks/usePermissions'
import SubmitApprovalModal from './SubmitApprovalModal'
import RecallApprovalModal from './RecallApprovalModal'
import VersionCompareModal from './VersionCompareModal'
import DrawerWorkflowTab from './DrawerWorkflowTab'
import DrawerInfoTab from './DrawerInfoTab'
import DrawerPreviewTab from './DrawerPreviewTab'
import DrawerActionToolbar from './DrawerActionToolbar'
import ConfirmModal from '../common/ConfirmModal'
import StatusBadge, { type StatusBadgeVariant } from '../common/StatusBadge'
import AlertBanner from '../common/AlertBanner'
import { toast } from '../common/toast'

interface VersionItem {
  id?: string | number
  versionNumber?: number
  changeSummary?: string
  createdDate?: string
  [key: string]: unknown
}

interface Approver {
  id?: string | number
  username?: string
  fullName?: string
  name?: string
  role?: string
  [key: string]: unknown
}

export interface DocumentDetailDrawerProps {
  documentId: string | number | null
  isOpen: boolean
  onClose: () => void
  onReload?: () => void
  onEdit?: (doc: Record<string, unknown>) => void
  mode?: 'initial_sign' | 'approve' | 'sign' | 'publish' | 'default'
  onWorkflowAction?: (act: string, docId: string | number) => void
}

export default function DocumentDetailDrawer({
  documentId,
  isOpen,
  onClose,
  onReload,
  onEdit,
  mode = 'default',
  onWorkflowAction,
}: DocumentDetailDrawerProps) {
  const permissions = usePermissions()
  const [activeTab, setActiveTab] = useState<'preview' | 'info' | 'workflow'>('preview')
  const [document, setDocument] = useState<Record<string, unknown> | null>(null)
  const [attachments, setAttachments] = useState<Attachment[]>([])
  const [activeAttachment, setActiveAttachment] = useState<Attachment | null>(null)
  const [versions, setVersions] = useState<VersionItem[]>([])
  const [approvers, setApprovers] = useState<Approver[]>([])
  const [timeline, setTimeline] = useState<TimelineItem[]>([])
  const [workflowLogs, setWorkflowLogs] = useState<TimelineItem[]>([])
  const [integrity, setIntegrity] = useState<{ valid?: boolean; verified?: boolean; hash?: string } | null>(null)

  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')

  // Modals con & xác nhận xóa
  const [showSubmitModal, setShowSubmitModal] = useState(false)
  const [showRecallModal, setShowRecallModal] = useState(false)
  const [compareModal, setCompareModal] = useState<{ from: number; to: number } | null>(null)
  const [fullscreenPreview, setFullscreenPreview] = useState(false)
  const [confirmDeleteDraft, setConfirmDeleteDraft] = useState(false)
  const [deleteAttachmentId, setDeleteAttachmentId] = useState<string | number | null>(null)
  const [confirmLoading, setConfirmLoading] = useState(false)

  // Preview state & ref for memory leak prevention
  const previewUrlRef = useRef<string | null>(null)
  const [previewState, setPreviewState] = useState<{
    loading: boolean
    url: string | null
    type: 'pdf' | 'image' | 'text' | 'unsupported' | 'empty'
    notice?: string
    text?: string
  }>({ loading: false, url: null, type: 'empty' })

  const isOfficeOrUnsupportedFormat = (ext: string = '', mime: string = '') => {
    const officeAndUnsupportedExts = [
      'docx', 'doc', 'dot', 'dotx', 'docm', 'dotm',
      'pptx', 'ppt', 'pptm', 'pot', 'potx', 'pps', 'ppsx',
      'xlsx', 'xls', 'xlsm', 'xlsb', 'xlt', 'xltx',
      'odt', 'ods', 'odp', 'ott', 'ots', 'otp', 'rtf',
      'zip', 'rar', '7z', 'tar', 'gz', 'bz2', 'xz',
      'exe', 'bin', 'dll', 'dmg', 'apk', 'dat',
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

  const loadAttachmentPreview = useCallback(async (att: Attachment) => {
    if (!documentId) return
    if (previewUrlRef.current) {
      URL.revokeObjectURL(previewUrlRef.current)
      previewUrlRef.current = null
    }

    const rawExt = att.fileExtension || att.originalFileName?.split('.').pop() || att.fileName?.split('.').pop() || ''
    const ext = rawExt.toLowerCase().replace(/^\./, '')
    const mime = ((att.contentType as string) || (att.mimeType as string) || '').toLowerCase()

    if (isOfficeOrUnsupportedFormat(ext, mime)) {
      setPreviewState({
        loading: false,
        url: null,
        type: 'unsupported',
        notice: `Định dạng tệp ${ext ? ext.toUpperCase() : 'DOCX'} (tài liệu Office) không hỗ trợ hiển thị trực tiếp trên trình duyệt web. Vui lòng tải xuống tệp để xem toàn bộ nội dung.`,
      })
      return
    }

    setPreviewState({ loading: true, url: null, type: 'pdf' })

    try {
      const rawData = await documentsApi.downloadAttachment(documentId, att.id)
      const blob = rawData instanceof Blob ? rawData : new Blob([rawData as BlobPart])
      const blobMime = blob.type.toLowerCase()
      const url = URL.createObjectURL(blob)
      previewUrlRef.current = url

      if (ext === 'pdf' || blobMime.includes('pdf')) {
        setPreviewState({ loading: false, url, type: 'pdf' })
      } else if (blobMime.startsWith('image/') || ['png', 'jpg', 'jpeg', 'gif', 'webp', 'svg'].includes(ext)) {
        setPreviewState({ loading: false, url, type: 'image' })
      } else if (blobMime.includes('text') || ['txt', 'json', 'csv', 'md', 'log'].includes(ext)) {
        const text = await blob.text()
        setPreviewState({ loading: false, url, type: 'text', text: text.slice(0, 8000) })
      } else {
        setPreviewState({
          loading: false,
          url: null,
          type: 'unsupported',
          notice: `Định dạng tệp (${ext ? ext.toUpperCase() : 'nhị phân'}) chưa được hỗ trợ xem trước trên trình duyệt.`,
        })
      }
    } catch {
      setPreviewState({
        loading: false,
        url: null,
        type: 'unsupported',
        notice: 'Không thể nạp dữ liệu từ máy chủ lưu trữ hoặc tệp tin bị lỗi.',
      })
    }
  }, [documentId])

  const loadData = useCallback(async () => {
    if (!documentId) return
    setLoading(true)
    setError('')
    setMessage('')

    try {
      const detail = await documentsApi.details(documentId).catch(() => null)
      if (!detail) {
        setError('Không tìm thấy thông tin hồ sơ văn bản.')
        return
      }

      const docObj = (detail.document || detail) as unknown as Record<string, unknown>
      setDocument(docObj)

      const atts = ((docObj.attachments || detail.attachments || []) as Attachment[])
      setAttachments(atts)

      // Ưu tiên tệp PDF hoặc tệp chính
      if (atts.length > 0) {
        const primaryPdf = atts.find(
          (a) => a.fileExtension?.toLowerCase() === 'pdf' || a.originalFileName?.toLowerCase().endsWith('.pdf')
        )
        const chosen = atts.find((a) => Boolean(a.isMainDocument || a.isMain)) || primaryPdf || atts[0]
        setActiveAttachment(chosen)
        void loadAttachmentPreview(chosen)
      } else {
        setActiveAttachment(null)
        setPreviewState({ loading: false, url: null, type: 'empty' })
      }

      const detailStatus = getDocumentStatus(docObj)
      const isPublicStatus = ['PUBLISHED', 'REVOKED'].includes(detailStatus)

      const [versionRes, approverRes, timelineRes, logRes, verifyRes] = await Promise.allSettled([
        isPublicStatus ? Promise.resolve([]) : documentsApi.versions(documentId),
        isPublicStatus ? Promise.resolve([]) : documentsApi.eligibleApprovers(documentId),
        documentsApi.timeline(documentId),
        isPublicStatus ? Promise.resolve([]) : documentsApi.workflowLogs(documentId),
        documentsApi.verifyIntegrity(documentId),
      ])

      if (versionRes.status === 'fulfilled') {
        const val = versionRes.value as { content?: VersionItem[]; items?: VersionItem[] } | VersionItem[] | undefined
        setVersions(Array.isArray(val) ? val : val?.content ?? val?.items ?? [])
      }
      if (approverRes.status === 'fulfilled') {
        const val = approverRes.value as { content?: Approver[]; items?: Approver[] } | Approver[] | undefined
        setApprovers(Array.isArray(val) ? val : val?.content ?? val?.items ?? [])
      }
      if (timelineRes.status === 'fulfilled') {
        const val = timelineRes.value as { content?: TimelineItem[]; items?: TimelineItem[] } | TimelineItem[] | undefined
        setTimeline(Array.isArray(val) ? val : val?.content ?? val?.items ?? [])
      }
      if (logRes.status === 'fulfilled') {
        const val = logRes.value as { content?: TimelineItem[]; items?: TimelineItem[] } | TimelineItem[] | undefined
        setWorkflowLogs(Array.isArray(val) ? val : val?.content ?? val?.items ?? [])
      }
      if (verifyRes.status === 'fulfilled') {
        setIntegrity(verifyRes.value)
      }
    } catch {
      setError('Đã xảy ra lỗi khi tải hồ sơ văn bản.')
    } finally {
      setLoading(false)
    }
  }, [documentId, loadAttachmentPreview])

  useEffect(() => {
    if (isOpen && documentId) {
      void loadData()
    } else {
      setDocument(null)
      setAttachments([])
      setActiveAttachment(null)
      setVersions([])
      setApprovers([])
      setTimeline([])
      setWorkflowLogs([])
      setIntegrity(null)
      if (previewUrlRef.current) {
        URL.revokeObjectURL(previewUrlRef.current)
        previewUrlRef.current = null
      }
      setPreviewState({ loading: false, url: null, type: 'empty' })
    }
  }, [isOpen, documentId, loadData])

  // Dọn dẹp URL blob khi unmount để tránh rò rỉ bộ nhớ
  useEffect(() => {
    return () => {
      if (previewUrlRef.current) {
        URL.revokeObjectURL(previewUrlRef.current)
        previewUrlRef.current = null
      }
    }
  }, [])

  // Lắng nghe phím ESC: ưu tiên đóng fullscreen, không đóng drawer khi đang có modal con mở
  useEffect(() => {
    const hasChildModalOpen = Boolean(
      confirmDeleteDraft ||
      deleteAttachmentId ||
      showSubmitModal ||
      showRecallModal ||
      compareModal
    )
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        if (fullscreenPreview) {
          setFullscreenPreview(false)
        } else if (!hasChildModalOpen) {
          onClose()
        }
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [
    isOpen,
    fullscreenPreview,
    confirmDeleteDraft,
    deleteAttachmentId,
    showSubmitModal,
    showRecallModal,
    compareModal,
    onClose,
  ])

  if (!isOpen || !documentId) return null

  const documentStatus = document ? getDocumentStatus(document) : 'DRAFT'
  const isPublicDoc = ['PUBLISHED', 'REVOKED'].includes(documentStatus)
  const documentActions = getAvailableDocumentActions(documentStatus, permissions.role)

  // Trích xuất thông tin yêu cầu chỉnh sửa nếu dự thảo bị trả lại / yêu cầu chỉnh sửa
  const revisionInfo = (() => {
    const isNeedsRevision = documentStatus === 'NEEDS_REVISION' || documentStatus === 'REJECTED'
    if (!isNeedsRevision) return null

    const revLog = [...workflowLogs].reverse().find(
      (log) => {
        const act = String(log.action || '').toUpperCase()
        return (act.includes('REVISION') || act.includes('REJECT') || act.includes('TRA_LAI')) && (log.comment || log.note || log.leadershipInstruction)
      }
    )

    const revTimeline = [...timeline].reverse().find(
      (tl) => {
        const act = String(tl.action || tl.actionType || '').toUpperCase()
        return (act.includes('REVISION') || act.includes('REJECT') || act.includes('TRA_LAI')) && (tl.comment || tl.note || tl.leadershipInstruction)
      }
    )

    const comment = revLog?.comment || revLog?.note || revTimeline?.comment || revTimeline?.note
    const leadershipInstruction = revLog?.leadershipInstruction || revTimeline?.leadershipInstruction
    const actor = revLog?.actorUsername || revTimeline?.actorUsername || revTimeline?.performedBy || 'Người kiểm duyệt'
    const time = revLog?.actionDate || revLog?.createdAt || revTimeline?.performedAt || revTimeline?.actionDate

    if (!comment && !leadershipInstruction) return null

    return {
      comment: comment || 'Yêu cầu điều chỉnh lại nội dung hồ sơ dự thảo trước khi trình lại.',
      actor,
      time,
      leadershipInstruction,
    }
  })()

  const downloadAttachmentFile = async (att: Attachment) => {
    try {
      const blob = await documentsApi.downloadAttachment(documentId, att.id)
      const url = URL.createObjectURL(blob)
      const link = window.document.createElement('a')
      link.href = url
      link.download = att.originalFileName ?? `attachment-${att.id}.${att.fileExtension || 'docx'}`
      link.click()
      URL.revokeObjectURL(url)
    } catch {
      setMessage('Không thể tải tệp đính kèm.')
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
      await documentsApi.uploadAttachment(documentId, file, isMain)
      await loadData()
      onReload?.()
      emitDocumentChange()
      setMessage(`Đã tải lên tệp "${file.name}" thành công!${isMain ? ' (Tệp chính)' : ''}`)
    } catch (err: unknown) {
      const resp = (err as { response?: { data?: { message?: string; errorCode?: string } } })?.response
      setMessage(resp?.data?.message || 'Tải tệp đính kèm thất bại.')
    }
    event.target.value = ''
  }

  // Mở hộp thoại xác nhận xóa dự thảo
  const deleteDraft = () => {
    setConfirmDeleteDraft(true)
  }

  // Thực thi xóa dự thảo sau khi người dùng xác nhận
  const executeDeleteDraft = async () => {
    if (!documentId) return
    setConfirmLoading(true)
    try {
      await documentsApi.delete(documentId)
      toast.success('Đã xóa dự thảo văn bản thành công.')
      emitDocumentChange()
      onReload?.()
      setConfirmDeleteDraft(false)
      onClose()
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message || 'Không thể xóa dự thảo văn bản.'
      setError(msg)
      toast.error(msg)
    } finally {
      setConfirmLoading(false)
    }
  }

  // Mở hộp thoại xác nhận xóa tệp đính kèm
  const deleteAttachment = (attachmentId: string | number) => {
    setDeleteAttachmentId(attachmentId)
  }

  // Thực thi xóa tệp đính kèm sau khi người dùng xác nhận
  const executeDeleteAttachment = async () => {
    if (!documentId || !deleteAttachmentId) return
    setConfirmLoading(true)
    try {
      await documentsApi.deleteAttachment(documentId, deleteAttachmentId)
      await loadData()
      onReload?.()
      emitDocumentChange()
      const msg = 'Đã xóa tệp đính kèm thành công.'
      setMessage(msg)
      toast.success(msg)
      setDeleteAttachmentId(null)
    } catch {
      const msg = 'Không thể xóa tệp đính kèm.'
      setMessage(msg)
      toast.error(msg)
    } finally {
      setConfirmLoading(false)
    }
  }

  const downloadDocument = async () => {
    try {
      if (documentStatus === 'PUBLISHED') {
        const blob = await documentsApi.download(documentId)
        const url = URL.createObjectURL(blob)
        const link = window.document.createElement('a')
        link.href = url
        link.download = `${document?.officialNumber || document?.title || documentId}.pdf`
        link.click()
        URL.revokeObjectURL(url)
        return
      }

      const mainAttachment = attachments.find((a) => a.isMainDocument) || attachments[0]
      if (mainAttachment) {
        await downloadAttachmentFile(mainAttachment)
        return
      }

      setMessage('Văn bản này chưa có tệp đính kèm để tải xuống.')
    } catch {
      setMessage('Không thể tải văn bản.')
    }
  }

  const compare = (versionNumber?: number) => {
    if (!versionNumber) return
    const current = (document?.currentVersion as number) ?? versionNumber
    const target = versionNumber === current && versions.length > 1 ? (versions[1]?.versionNumber ?? 1) : versionNumber
    setCompareModal({ from: target, to: current })
  }

  const restore = async (versionNumber?: number) => {
    if (!versionNumber) return
    try {
      await documentsApi.restoreVersion(documentId, versionNumber)
      await loadData()
      onReload?.()
      emitDocumentChange()
      setMessage(`Đã khôi phục phiên bản ${versionNumber}.`)
    } catch {
      setMessage('Không thể khôi phục phiên bản.')
    }
  }

  // Ánh xạ trạng thái văn bản sang biến thể màu của StatusBadge
  const getDrawerStatusVariant = (status: string): StatusBadgeVariant => {
    if (status === 'APPROVED' || status === 'PUBLISHED' || status === 'ISSUED') return 'ok'
    if (status === 'INITIAL_SIGNED' || status === 'IN_REVIEW' || status === 'SUBMITTED' || status === 'PENDING_APPROVAL') return 'accent'
    if (status === 'NEEDS_REVISION' || status === 'PENDING_SIGN') return 'warn'
    if (status === 'REJECTED' || status === 'REVOKED') return 'bad'
    return 'neutral'
  }

  return (
    <div className="fixed inset-0 z-50 overflow-hidden flex justify-end">
      {/* Nền tối phía sau ngăn cách với trang chính */}
      <div
        className="fixed inset-0 bg-ink/40 transition-opacity cursor-pointer"
        onClick={onClose}
        title="Nhấp vào ngoài hoặc bấm phím ESC để đóng cửa sổ hồ sơ"
      />

      {/* Cửa sổ hồ sơ trượt từ cạnh phải (Slide-over Drawer) */}
      <aside
        className="relative z-10 w-full max-w-2xl lg:max-w-3xl xl:max-w-4xl bg-canvas border-l border-rule flex flex-col h-full"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Sticky Header nền đặc chuẩn Swiss Minimalism */}
        <div className="sticky top-0 z-20 bg-canvas border-b border-rule p-4 sm:p-5 flex items-start justify-between gap-3">
          <div className="space-y-1.5 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="font-mono tabular-nums text-brand text-xs font-bold bg-brand/5 border border-brand/30 px-2 py-0.5 rounded-sm">
                {(document?.draftCode as string) || (document?.docCode as string) || (document?.ref as string) || `Mã #${documentId}`}
              </span>
              <StatusBadge variant={getDrawerStatusVariant(documentStatus)}>
                {DOCUMENT_STATUS_LABELS[documentStatus] ?? (document?.statusDescription as string) ?? 'Đang xử lý'}
              </StatusBadge>
              {integrity?.valid && (
                <StatusBadge variant="ok">SHA-256</StatusBadge>
              )}
            </div>
            <h2 className="font-semibold text-ink text-base sm:text-lg leading-snug line-clamp-2" title={(document?.title as string) || ''}>
              {(document?.title as string) || `Văn bản #${documentId}`}
            </h2>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <Link
              to={`/documents/${documentId}`}
              className="px-3 py-1.5 text-xs font-medium text-brand hover:text-brand-dim bg-brand/5 hover:bg-brand/10 border border-brand/30 rounded-sm transition-colors"
              title="Mở toàn bộ trang hồ sơ chuyên sâu"
            >
              Trang hồ sơ
            </Link>
            <button
              type="button"
              onClick={onClose}
              className="px-2.5 py-1.5 rounded-sm border border-rule text-dim hover:text-ink hover:bg-surface text-xs font-medium cursor-pointer transition-colors"
              title="Đóng cửa sổ hồ sơ (ESC)"
            >
              Đóng
            </button>
          </div>
        </div>

        {/* Thanh chuyển tab nội dung */}
        <div className="flex items-center border-b border-rule bg-surface px-4 sm:px-5 gap-1 shrink-0">
          <button
            type="button"
            onClick={() => setActiveTab('preview')}
            className={`px-3.5 py-2.5 text-xs font-medium border-b-2 transition-colors flex items-center gap-1.5 cursor-pointer ${
              activeTab === 'preview'
                ? 'border-brand text-brand font-semibold'
                : 'border-transparent text-dim hover:text-ink'
            }`}
          >
            <span>Bản xem trước & Đính kèm</span>
            {attachments.length > 0 && (
              <span className="text-[11px] px-1.5 py-0.5 rounded-sm bg-canvas border border-rule font-mono tabular-nums">
                {attachments.length}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('info')}
            className={`px-3.5 py-2.5 text-xs font-medium border-b-2 transition-colors flex items-center gap-1.5 cursor-pointer ${
              activeTab === 'info'
                ? 'border-brand text-brand font-semibold'
                : 'border-transparent text-dim hover:text-ink'
            }`}
          >
            <span>Thông tin hồ sơ & Phiên bản</span>
            {versions.length > 0 && (
              <span className="text-[11px] px-1.5 py-0.5 rounded-sm bg-canvas border border-rule font-mono tabular-nums">
                v{versions[0]?.versionNumber || versions.length}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('workflow')}
            className={`px-3.5 py-2.5 text-xs font-medium border-b-2 transition-colors flex items-center gap-1.5 cursor-pointer ${
              activeTab === 'workflow'
                ? 'border-brand text-brand font-semibold'
                : 'border-transparent text-dim hover:text-ink'
            }`}
          >
            <span>Luồng xử lý & Nhật ký</span>
            {timeline.length > 0 && (
              <span className="text-[11px] px-1.5 py-0.5 rounded-sm bg-canvas border border-rule font-mono tabular-nums">
                {timeline.length}
              </span>
            )}
          </button>
        </div>

        {/* Thông báo & Cảnh báo */}
        {message && (
          <div className="mx-5 mt-3">
            <AlertBanner variant="info" onClose={() => setMessage('')}>
              {message}
            </AlertBanner>
          </div>
        )}
        {error && (
          <div className="mx-5 mt-3">
            <AlertBanner variant="bad" onClose={() => setError('')}>
              {error}
            </AlertBanner>
          </div>
        )}

        {/* Banner cảnh báo yêu cầu chỉnh sửa nếu trạng thái là NEEDS_REVISION hoặc REJECTED */}
        {revisionInfo && (
          <div className="mx-5 mt-3">
            <AlertBanner
              variant="warn"
              title={`Ý kiến yêu cầu chỉnh sửa từ ${revisionInfo.actor}${revisionInfo.time ? ` · ${new Date(revisionInfo.time).toLocaleString('vi-VN')}` : ''}`}
            >
              <div className="space-y-1.5 mt-1">
                <div className="text-xs text-ink bg-canvas p-2.5 rounded-sm border border-rule whitespace-pre-wrap">
                  {revisionInfo.comment}
                </div>
                {revisionInfo.leadershipInstruction && (
                  <div className="text-xs text-ink">
                    <span className="font-semibold text-warn">Ý kiến chỉ đạo: </span>
                    <span>{revisionInfo.leadershipInstruction}</span>
                  </div>
                )}
                <p className="text-[11px] text-dim">
                  Người soạn thảo vui lòng kiểm tra các góp ý trên và chỉnh sửa lại văn bản trước khi nộp lại.
                </p>
              </div>
            </AlertBanner>
          </div>
        )}

        {/* Thân cửa sổ (Scrollable Content) */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {loading ? (
            <div className="h-64 flex flex-col items-center justify-center bg-surface rounded-sm border border-rule text-dim text-xs gap-3">
              <div className="w-7 h-7 border-2 border-brand border-t-transparent rounded-full animate-spin" />
              <span>Đang tải thông tin hồ sơ văn bản #{documentId}...</span>
            </div>
          ) : activeTab === 'preview' ? (
            <DrawerPreviewTab
              documentId={documentId}
              documentTitle={(document?.title as string) || `Văn bản #${documentId}`}
              documentStatus={documentStatus}
              attachments={attachments}
              activeAttachment={activeAttachment}
              previewState={previewState}
              fullscreenPreview={fullscreenPreview}
              setFullscreenPreview={setFullscreenPreview}
              onSelectAttachment={(file) => {
                setActiveAttachment(file)
                void loadAttachmentPreview(file)
              }}
              onUploadAttachment={(e) => void uploadAttachment(e)}
              onDownloadAttachment={(file) => void downloadAttachmentFile(file)}
              onDeleteAttachment={(attId) => void deleteAttachment(attId)}
              onPreviewError={() => {
                setPreviewState({
                  loading: false,
                  url: null,
                  type: 'unsupported',
                  notice: 'Trình duyệt không thể giải mã nội dung tài liệu PDF này.',
                })
              }}
            />
          ) : activeTab === 'info' ? (
            <DrawerInfoTab
              document={document}
              integrity={integrity}
              approvers={approvers}
              versions={versions}
              isPublicDoc={isPublicDoc}
              onCompare={compare}
              onRestore={(verNum) => void restore(verNum)}
            />
          ) : (
            <DrawerWorkflowTab
              documentStatus={documentStatus}
              timeline={timeline}
              workflowLogs={workflowLogs}
              isPublicDoc={isPublicDoc}
            />
          )}
        </div>

        {/* Sticky Footer với các nút thao tác nghiệp vụ */}
        <DrawerActionToolbar
          documentId={documentId}
          document={document}
          documentStatus={documentStatus}
          mode={mode}
          documentActions={documentActions}
          canEdit={permissions.canEdit(document || {})}
          canRecall={permissions.canRecall(document || {})}
          canDelete={permissions.canDelete(document || {})}
          onWorkflowAction={onWorkflowAction}
          onSubmitClick={() => setShowSubmitModal(true)}
          onRecallClick={() => setShowRecallModal(true)}
          onEditClick={onEdit ? (doc) => {
            onClose()
            onEdit(doc)
          } : undefined}
          onDeleteClick={() => void deleteDraft()}
          onDownloadClick={() => void downloadDocument()}
          onClose={onClose}
        />
      </aside>

      {/* Modal con: Trình duyệt */}
      {showSubmitModal && (
        <SubmitApprovalModal
          documentId={documentId}
          documentTitle={(document?.title as string) || `Văn bản #${documentId}`}
          hasContentOrAttachment={Boolean(document?.content?.toString().trim()) || attachments.length > 0}
          hasSummary={Boolean(document?.summary?.toString().trim())}
          hasPdfAttachment={attachments.some((a) => a.fileExtension?.toLowerCase() === 'pdf' || a.originalFileName?.toLowerCase().endsWith('.pdf'))}
          onClose={() => setShowSubmitModal(false)}
          onSuccess={(msg) => {
            setMessage(msg)
            void loadData()
            onReload?.()
            emitDocumentChange()
          }}
        />
      )}

      {/* Modal con: Thu hồi duyệt */}
      {showRecallModal && (
        <RecallApprovalModal
          documentId={documentId}
          documentTitle={(document?.title as string) || `Văn bản #${documentId}`}
          onClose={() => setShowRecallModal(false)}
          onSuccess={(msg) => {
            setMessage(msg)
            void loadData()
            onReload?.()
            emitDocumentChange()
          }}
        />
      )}

      {/* Modal con: So sánh phiên bản */}
      {compareModal && (
        <VersionCompareModal
          documentId={documentId}
          fromVersion={compareModal.from}
          toVersion={compareModal.to}
          availableVersions={versions}
          onClose={() => setCompareModal(null)}
        />
      )}

      {/* Hộp thoại xác nhận xóa dự thảo */}
      <ConfirmModal
        open={confirmDeleteDraft}
        title="Xác nhận xóa dự thảo"
        description={`Bạn có chắc chắn muốn xóa dự thảo "${(document?.title as string) || documentId}" không? Hành động này sẽ xóa dự thảo và toàn bộ tệp liên quan.`}
        confirmText="Xóa"
        cancelText="Hủy"
        variant="danger"
        loading={confirmLoading}
        onConfirm={executeDeleteDraft}
        onCancel={() => setConfirmDeleteDraft(false)}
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
        onConfirm={executeDeleteAttachment}
        onCancel={() => setDeleteAttachmentId(null)}
      />
    </div>
  )
}
