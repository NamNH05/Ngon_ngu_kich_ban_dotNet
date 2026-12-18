// Trang quản lý văn bản dự thảo cá nhân theo luồng nghiệp vụ
import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import documentsApi from '../../api/documents.api'
import dictionaryApi from '../../api/dictionary.api'
import orgNodesApi from '../../api/orgNodes.api'
import type { DocumentDraft, OrgNode, TimelineItem } from '../../api/types'
import { emitDocumentChange } from '../../utils/documentEvents'
import SubmitApprovalModal from '../../components/documents/SubmitApprovalModal'
import RecallApprovalModal from '../../components/documents/RecallApprovalModal'
import DocumentDetailDrawer from '../../components/documents/DocumentDetailDrawer'
import CreateEditDraftModal from '../../components/documents/CreateEditDraftModal'
import PaginationControls from '../../components/common/PaginationControls'
import ConfirmModal from '../../components/common/ConfirmModal'
import StatusBadge, { type StatusBadgeVariant } from '../../components/common/StatusBadge'
import AlertBanner from '../../components/common/AlertBanner'
import { toast } from '../../components/common/toast'
import { DOCUMENT_STATUS_LABELS, getAvailableDocumentActions, getDocumentStatus } from '../../constants/documentStatuses'
import { DEFAULT_ISSUING_ORG_ID } from '../../constants/app'
import { usePermissions } from '../../hooks/usePermissions'
import { flattenOrgNodes, DEFAULT_COMPLETE_ORG_NODES, type FlatOrgNodeOption } from '../../utils/orgNodes'

interface DocTypeOption {
  id?: number | string
  itemCd?: string
  code?: string
  nameVn?: string
  name?: string
}

const DEFAULT_DOC_TYPES: DocTypeOption[] = [
  { id: 3001, itemCd: 'QUYET_DINH', nameVn: 'Quyết định' },
  { id: 3002, itemCd: 'NGHI_QUYET', nameVn: 'Nghị quyết' },
  { id: 3003, itemCd: 'THONG_BAO', nameVn: 'Thông báo' },
  { id: 3004, itemCd: 'CHI_THI', nameVn: 'Chỉ thị' },
  { id: 3005, itemCd: 'CONG_VAN', nameVn: 'Công văn' },
]

export default function VanBanPage() {
  const permissions = usePermissions()
  const [drafts, setDrafts] = useState<DocumentDraft[]>([])
  const [docTypes, setDocTypes] = useState<DocTypeOption[]>(DEFAULT_DOC_TYPES)
  const [orgNodes, setOrgNodes] = useState<FlatOrgNodeOption[]>(() => flattenOrgNodes(DEFAULT_COMPLETE_ORG_NODES))
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [successMsg, setSuccessMsg] = useState('')
  const [showCreate, setShowCreate] = useState(false)
  const [editingId, setEditingId] = useState<string | number | null>(null)
  const [saving, setSaving] = useState(false)
  // Trả về biến thể màu sắc StatusBadge tương ứng với trạng thái văn bản
  const getDraftStatusVariant = (status: string): StatusBadgeVariant => {
    if (status === 'DRAFT') return 'neutral'
    if (status === 'NEEDS_REVISION') return 'warn'
    if (status === 'REJECTED' || status === 'REVOKED') return 'bad'
    if (status === 'APPROVED' || status === 'ISSUED' || status === 'PUBLISHED') return 'ok'
    if (['SUBMITTED', 'IN_REVIEW', 'INITIAL_SIGNED', 'LEADER_REVIEW', 'PENDING_REVIEW', 'PENDING_APPROVAL', 'WAITING_APPROVAL', 'PENDING_SIGN'].includes(status)) {
      return 'accent'
    }
    return 'neutral'
  }

  const [submitModalDoc, setSubmitModalDoc] = useState<DocumentDraft | null>(null)
  const [recallModalDoc, setRecallModalDoc] = useState<{ id: string | number; title: string } | null>(null)
  const [deleteConfirmDoc, setDeleteConfirmDoc] = useState<DocumentDraft | null>(null)
  const [deleting, setDeleting] = useState(false)

  // Slide-over Drawer hồ sơ văn bản
  const [selectedId, setSelectedId] = useState<string | number | null>(null)

  // Form states
  const [title, setTitle] = useState('')
  const [summary, setSummary] = useState('')
  const [content, setContent] = useState('')
  const [documentTypeId, setDocumentTypeId] = useState<string | number>(DEFAULT_DOC_TYPES[0]?.id ?? '')
  const [documentTypeCd, setDocumentTypeCd] = useState(DEFAULT_DOC_TYPES[0]?.itemCd || 'QUYET_DINH')
  const [issuingOrgNodeId, setIssuingOrgNodeId] = useState<string | number>(DEFAULT_ISSUING_ORG_ID)
  const [urgencyLevel, setUrgencyLevel] = useState('NORMAL')
  const [securityLevel, setSecurityLevel] = useState('NORMAL')
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [keywordFilter, setKeywordFilter] = useState('')
  const [typeFilter, setTypeFilter] = useState('')
  const [statusTab, setStatusTab] = useState<'ALL' | 'DRAFT' | 'IN_REVIEW' | 'PENDING_APPROVAL' | 'NEEDS_REVISION' | 'APPROVED' | 'REJECTED'>('ALL')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(8)
  const [revisionNotice, setRevisionNotice] = useState<{
    comment: string
    actor: string
    time: string
    leadershipInstruction?: string
  } | null>(null)

  const loadDrafts = useCallback((searchKeyword?: string, searchType?: string) => {
    setLoading(true)
    setError('')
    const effectiveKeyword = searchKeyword !== undefined ? searchKeyword : keywordFilter
    const effectiveType = searchType !== undefined ? searchType : typeFilter
    const baseParams = {
      keyword: effectiveKeyword?.trim() || undefined,
      documentTypeCd: effectiveType?.trim() || undefined,
      page: 0,
      size: 100,
    }

    documentsApi
      .drafts(baseParams)
      .then((res: unknown) => {
        const val = res as { content?: unknown[]; items?: unknown[] } | unknown[]
        const items = (Array.isArray(val) ? val : (val as { content?: unknown[] })?.content ?? (val as { items?: unknown[] })?.items ?? []) as DocumentDraft[]
        setDrafts(items)
      })
      .catch(() => setError('Không thể tải danh sách dự thảo.'))
      .finally(() => setLoading(false))
  }, [keywordFilter, typeFilter])

  // Debounced draft loading when keyword or type filter changes
  useEffect(() => {
    const timer = setTimeout(() => {
      loadDrafts(keywordFilter, typeFilter)
    }, 350)
    return () => clearTimeout(timer)
  }, [keywordFilter, typeFilter, loadDrafts])

  useEffect(() => {
    // Load dynamic dictionary document types (DOCUMENT_TYPE_CD per Mục 4.5 & 5.5)
    dictionaryApi
      .lookupByGroups(['DOCUMENT_TYPE_CD', 'DOCUMENT_TYPE'])
      .then((res) => {
        const items = Array.isArray(res) ? res : (res as { content?: DocTypeOption[] })?.content || []
        if (items.length > 0) {
          setDocTypes(items as DocTypeOption[])
          const first = items[0]
          if (first.id) setDocumentTypeId(first.id)
          if (first.itemCd || (first as unknown as { code?: string }).code) {
            setDocumentTypeCd(first.itemCd || (first as unknown as { code?: string }).code || 'QUYET_DINH')
          }
        }
      })
      .catch(() => {
        // Fallback to list()
        dictionaryApi.list({ groupCd: 'DOCUMENT_TYPE_CD', size: 100 })
          .then((res) => {
            const items = res?.content || (Array.isArray(res) ? res : [])
            if (items.length > 0) setDocTypes(items as DocTypeOption[])
          })
          .catch(() => {})
      })

    // Load draft options & full orgNodes tree (per Mục 5.8.2 & Mục 5.5)
    Promise.allSettled([
      documentsApi.draftOptions(),
      orgNodesApi.list(),
    ])
      .then(([draftOptsRes, orgNodesRes]) => {
        let fullList: OrgNode[] = []
        if (orgNodesRes.status === 'fulfilled') {
          const raw = Array.isArray(orgNodesRes.value) ? orgNodesRes.value : (orgNodesRes.value as { content?: OrgNode[] })?.content || []
          if (raw.length > 0) fullList = raw as OrgNode[]
        }
        if (fullList.length === 0) {
          fullList = DEFAULT_COMPLETE_ORG_NODES
        }

        const flattenedFull = flattenOrgNodes(fullList)
        setOrgNodes(flattenedFull)

        // Pre-select user's authorized issuing org if returned by draftOptions
        if (draftOptsRes.status === 'fulfilled' && draftOptsRes.value?.issuingOrgs && draftOptsRes.value.issuingOrgs.length > 0) {
          const firstAuthorized = draftOptsRes.value.issuingOrgs[0]
          if (firstAuthorized?.id) {
            setIssuingOrgNodeId(firstAuthorized.id)
          } else if (flattenedFull[0]?.id) {
            setIssuingOrgNodeId(flattenedFull[0].id)
          }
        } else if (flattenedFull[0]?.id) {
          setIssuingOrgNodeId(flattenedFull[0].id)
        }
      })
      .catch(() => {
        const fallback = flattenOrgNodes(DEFAULT_COMPLETE_ORG_NODES)
        setOrgNodes(fallback)
        if (fallback[0]?.id) setIssuingOrgNodeId(fallback[0].id)
      })
  }, [])

  const handleSelectDocType = (typeId: string | number) => {
    setDocumentTypeId(typeId)
    const selected = docTypes.find((t) => String(t.id) === String(typeId))
    if (selected) {
      setDocumentTypeCd(selected.itemCd || selected.code || 'QUYET_DINH')
    }
  }

  const resetForm = () => {
    setEditingId(null)
    setTitle('')
    setSummary('')
    setContent('')
    setSelectedFile(null)
    setRevisionNotice(null)
    if (docTypes[0]?.id) setDocumentTypeId(docTypes[0].id)
    if (orgNodes[0]?.id) setIssuingOrgNodeId(orgNodes[0].id)
    setUrgencyLevel('NORMAL')
    setSecurityLevel('NORMAL')
  }

  const handleEdit = (draft: DocumentDraft) => {
    const d = draft as DocumentDraft & { content?: string; documentTypeId?: number | string; issuingOrgNodeId?: number | string }
    setEditingId(draft.id ?? null)
    setTitle(draft.title || '')
    setSummary(draft.summary || '')
    setContent(d.content || '')
    setSelectedFile(null)
    if (d.documentTypeId) setDocumentTypeId(d.documentTypeId)
    if (draft.documentTypeCd) setDocumentTypeCd(draft.documentTypeCd)
    if (d.issuingOrgNodeId) setIssuingOrgNodeId(d.issuingOrgNodeId)
    setUrgencyLevel(draft.urgencyLevel || 'NORMAL')
    setSecurityLevel(draft.securityLevel || 'NORMAL')
    setRevisionNotice(null)

    const st = String(draft.status || '').toUpperCase()
    if ((st === 'NEEDS_REVISION' || st === 'REJECTED') && draft.id) {
      documentsApi.timeline(draft.id)
        .then((res: unknown) => {
          const raw = res as { content?: TimelineItem[] } | TimelineItem[]
          const list = Array.isArray(raw) ? raw : raw?.content || []
          const revItem = [...list].reverse().find((item: TimelineItem) => {
            const act = String(item.action || item.actionType || '').toUpperCase()
            return (act.includes('REVISION') || act.includes('REJECT') || act.includes('TRA_LAI')) && (item.comment || item.note || item.leadershipInstruction)
          })
          if (revItem) {
            setRevisionNotice({
              comment: revItem.comment || revItem.note || 'Yêu cầu chỉnh sửa lại nội dung dự thảo.',
              actor: revItem.actorUsername || revItem.actorName || revItem.performedBy || 'Người kiểm duyệt',
              time: revItem.performedAt || revItem.actionDate || revItem.createdAt || '',
              leadershipInstruction: revItem.leadershipInstruction,
            })
          } else {
            setRevisionNotice({
              comment: 'Dự thảo đã bị yêu cầu chỉnh sửa hoặc trả lại.',
              actor: 'Người kiểm duyệt',
              time: '',
            })
          }
        })
        .catch(() => {
          setRevisionNotice({
            comment: 'Dự thảo cần được hoàn thiện và chỉnh sửa trước khi gửi lại.',
            actor: 'Người kiểm duyệt',
            time: '',
          })
        })
    }

    setShowCreate(true)
    setError('')
  }

  // Mở hộp thoại xác nhận xóa dự thảo
  const handleDeleteDraft = (draft: DocumentDraft) => {
    setDeleteConfirmDoc(draft)
  }

  // Thực thi xóa mềm dự thảo sau khi người dùng xác nhận
  const confirmDeleteDraft = async () => {
    if (!deleteConfirmDoc?.id) return
    setDeleting(true)
    try {
      await documentsApi.delete(deleteConfirmDoc.id)
      setDrafts((prev) => prev.filter((d) => String(d.id) !== String(deleteConfirmDoc.id)))
      if (selectedId === deleteConfirmDoc.id) setSelectedId(null)
      const msg = 'Đã xóa dự thảo văn bản thành công.'
      setSuccessMsg(msg)
      toast.success(msg)
      emitDocumentChange()
      setDeleteConfirmDoc(null)
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message || 'Không thể xóa dự thảo văn bản.'
      setError(msg)
      toast.error(msg)
    } finally {
      setDeleting(false)
    }
  }


  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!title.trim()) {
      setError('Vui lòng nhập tiêu đề dự thảo.')
      return
    }
    if (!summary.trim()) {
      setError('Vui lòng nhập trích yếu nội dung dự thảo.')
      return
    }
    setSaving(true)
    setError('')
    try {
      const orgId = issuingOrgNodeId ? Number(issuingOrgNodeId) : (orgNodes[0]?.id ? Number(orgNodes[0].id) : DEFAULT_ISSUING_ORG_ID)
      let targetDocId = editingId

      if (editingId) {
        await documentsApi.update(editingId, {
          title: title.trim(),
          summary: summary.trim(),
          content: content.trim(),
          documentTypeCd,
          issuingOrgNodeId: orgId,
          changeSummary: 'Cập nhật nội dung dự thảo',
        })
        setSuccessMsg('Đã cập nhật dự thảo thành công!')
      } else {
        const payload = {
          title: title.trim(),
          summary: summary.trim(),
          content: content.trim(),
          documentTypeCd,
          issuingOrgNodeId: orgId,
          securityLevel: securityLevel || 'NORMAL',
          urgencyLevel: urgencyLevel || 'NORMAL',
        }
        const created = await documentsApi.create(payload) as { id?: string | number; data?: { id?: string | number }; documentId?: string | number }
        targetDocId = created?.id || created?.data?.id || created?.documentId || null
        setSuccessMsg('Đã tạo dự thảo văn bản thành công!')
      }

      if (selectedFile && targetDocId) {
        try {
          await documentsApi.uploadAttachment(targetDocId, selectedFile, true)
          setSuccessMsg('Đã lưu dự thảo và đính kèm tệp văn bản chính thành công!')
        } catch (attErr: unknown) {
          const attMsg = (attErr as { response?: { data?: { message?: string } } })?.response?.data?.message
          setError(`Dự thảo đã được lưu, nhưng tải tệp đính kèm thất bại: ${attMsg || 'Vui lòng mở chi tiết hồ sơ để tải lại tệp.'}`)
          return
        }
      }

      setShowCreate(false)
      resetForm()
      loadDrafts()
      emitDocumentChange()
      setTimeout(() => setSuccessMsg(''), 3000)
    } catch (err: unknown) {
      const e = err as { response?: { data?: { message?: string; errorCode?: string } }; message?: string }
      const msg = e.response?.data?.message || (e.response?.data?.errorCode ? `Lỗi: ${e.response.data.errorCode}` : e.message)
      setError(msg || (editingId ? 'Cập nhật dự thảo thất bại.' : 'Tạo dự thảo thất bại. Vui lòng kiểm tra lại thông tin.'))
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="p-6 space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display font-bold text-ink text-lg">Quản lý văn bản cá nhân</h1>
          <p className="text-dim text-xs mt-0.5">Danh sách các dự thảo văn bản do bạn tạo hoặc theo dõi</p>
        </div>
        <button
          type="button"
          onClick={() => {
            resetForm()
            setShowCreate(true)
            setError('')
          }}
          className="bg-brand text-white text-xs px-3.5 py-2 rounded-sm font-medium cursor-pointer hover:bg-brand-dim transition-colors"
        >
          + Tạo dự thảo mới
        </button>
      </div>

      {successMsg && (
        <AlertBanner variant="ok" onClose={() => setSuccessMsg('')}>
          {successMsg}
        </AlertBanner>
      )}
      {error && !showCreate && (
        <AlertBanner variant="bad" onClose={() => setError('')}>
          {error}
        </AlertBanner>
      )}

      <CreateEditDraftModal
        isOpen={showCreate}
        editingId={editingId}
        title={title}
        setTitle={setTitle}
        summary={summary}
        setSummary={setSummary}
        content={content}
        setContent={setContent}
        documentTypeId={documentTypeId}
        handleSelectDocType={handleSelectDocType}
        issuingOrgNodeId={issuingOrgNodeId}
        setIssuingOrgNodeId={setIssuingOrgNodeId}
        urgencyLevel={urgencyLevel}
        setUrgencyLevel={setUrgencyLevel}
        securityLevel={securityLevel}
        setSecurityLevel={setSecurityLevel}
        selectedFile={selectedFile}
        setSelectedFile={setSelectedFile}
        docTypes={docTypes}
        orgNodes={orgNodes}
        revisionNotice={revisionNotice}
        error={error}
        setError={setError}
        saving={saving}
        onClose={() => {
          setShowCreate(false)
          resetForm()
        }}
        onSubmit={handleSubmit}
      />

      {/* Tabs Phân loại trạng thái văn bản theo luồng nghiệp vụ */}
      {(() => {
        const STATUS_GROUPS: Record<string, string[]> = {
          DRAFT: ['DRAFT'],
          IN_REVIEW: ['IN_REVIEW', 'SUBMITTED', 'PENDING_REVIEW', 'WAITING_APPROVAL'],
          PENDING_APPROVAL: ['PENDING_APPROVAL', 'INITIAL_SIGNED', 'LEADER_REVIEW'],
          NEEDS_REVISION: ['NEEDS_REVISION'],
          APPROVED: ['APPROVED', 'PENDING_SIGN', 'ISSUED', 'PUBLISHED'],
          REJECTED: ['REJECTED'],
        }

        const counts = {
          all: drafts.length,
          draft: drafts.filter((d) => STATUS_GROUPS.DRAFT.includes(getDocumentStatus(d))).length,
          inReview: drafts.filter((d) => STATUS_GROUPS.IN_REVIEW.includes(getDocumentStatus(d))).length,
          pendingApproval: drafts.filter((d) => STATUS_GROUPS.PENDING_APPROVAL.includes(getDocumentStatus(d))).length,
          needsRevision: drafts.filter((d) => STATUS_GROUPS.NEEDS_REVISION.includes(getDocumentStatus(d))).length,
          approved: drafts.filter((d) => STATUS_GROUPS.APPROVED.includes(getDocumentStatus(d))).length,
          rejected: drafts.filter((d) => STATUS_GROUPS.REJECTED.includes(getDocumentStatus(d))).length,
        }

        const filteredDrafts = drafts.filter((draft) => {
          if (statusTab !== 'ALL') {
            const group = STATUS_GROUPS[statusTab]
            if (group && !group.includes(getDocumentStatus(draft))) return false
          }
          if (typeFilter && draft.documentTypeCd && draft.documentTypeCd !== typeFilter) {
            return false
          }
          if (keywordFilter?.trim()) {
            const kw = keywordFilter.trim().toLowerCase()
            const matches =
              (draft.title && draft.title.toLowerCase().includes(kw)) ||
              (draft.summary && draft.summary.toLowerCase().includes(kw)) ||
              (draft.draftCode && draft.draftCode.toLowerCase().includes(kw)) ||
              (draft.officialNumber && draft.officialNumber.toLowerCase().includes(kw))
            if (!matches) return false
          }
          return true
        })

        const totalPages = Math.ceil(filteredDrafts.length / pageSize) || 1
        const paginatedDrafts = filteredDrafts.slice((page - 1) * pageSize, page * pageSize)

        return (
          <>
            <div className="flex gap-2 overflow-x-auto pb-2 border-b border-rule">
              {[
                { id: 'ALL', label: 'Tất cả văn bản', count: counts.all },
                { id: 'DRAFT', label: 'Bản nháp', count: counts.draft },
                { id: 'IN_REVIEW', label: 'Đang thẩm định (Chờ ký nháy)', count: counts.inReview },
                { id: 'PENDING_APPROVAL', label: 'Chờ Lãnh đạo duyệt', count: counts.pendingApproval },
                { id: 'NEEDS_REVISION', label: 'Cần sửa đổi', count: counts.needsRevision },
                { id: 'APPROVED', label: 'Đã duyệt / Ban hành', count: counts.approved },
                { id: 'REJECTED', label: 'Bị từ chối', count: counts.rejected },
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setStatusTab(tab.id as typeof statusTab)
                    setPage(1)
                  }}
                  className={`flex items-center gap-2 px-3 py-1.5 rounded-sm text-xs font-medium cursor-pointer transition-colors whitespace-nowrap border ${
                    statusTab === tab.id
                      ? 'bg-brand text-white border-brand font-semibold'
                      : 'bg-surface text-dim hover:text-ink border-rule'
                  }`}
                >
                  <span>{tab.label}</span>
                  <span
                    className={`text-[11px] px-1.5 py-0.5 rounded-sm font-mono tabular-nums ${
                      statusTab === tab.id ? 'bg-canvas text-brand font-semibold' : 'bg-canvas text-faint border border-rule'
                    }`}
                  >
                    {tab.count}
                  </span>
                </button>
              ))}
            </div>

            {/* Thanh lọc danh sách dự thảo */}
            <div className="flex flex-wrap items-center gap-3 bg-canvas border border-rule p-3 rounded-sm">
              <input
                type="text"
                value={keywordFilter}
                onChange={(e) => {
                  setKeywordFilter(e.target.value)
                  setPage(1)
                }}
                placeholder="Tìm theo tiêu đề, trích yếu hoặc mã..."
                className="w-72 sm:w-80 bg-canvas border border-rule rounded-sm px-3 py-1.5 text-xs text-ink focus:border-brand"
              />
              <select
                value={typeFilter}
                onChange={(e) => {
                  setTypeFilter(e.target.value)
                  setPage(1)
                }}
                className="bg-canvas border border-rule rounded-sm px-3 py-1.5 text-xs text-ink focus:border-brand"
              >
                <option value="">Tất cả loại văn bản</option>
                {docTypes.map((dt) => (
                  <option key={dt.itemCd || dt.code || dt.id} value={dt.itemCd || dt.code}>
                    {dt.nameVn || dt.name}
                  </option>
                ))}
              </select>
              {(keywordFilter || typeFilter) && (
                <button
                  type="button"
                  onClick={() => {
                    setKeywordFilter('')
                    setTypeFilter('')
                    setPage(1)
                    loadDrafts('', '')
                  }}
                  className="text-xs text-dim hover:text-ink px-2 py-1 cursor-pointer"
                >
                  Xóa bộ lọc
                </button>
              )}
            </div>

            <div className="bg-canvas border border-rule rounded-sm overflow-hidden">
              {loading ? (
                <p className="p-8 text-center text-faint text-xs">Đang tải văn bản...</p>
              ) : filteredDrafts.length === 0 ? (
                <div className="p-12 text-center text-xs space-y-2">
                  <p className="font-semibold text-ink text-sm">
                    {drafts.length === 0 ? 'Chưa có văn bản dự thảo nào' : 'Không có văn bản nào trong mục này'}
                  </p>
                  <p className="text-dim text-xs max-w-md mx-auto">
                    {drafts.length === 0
                      ? 'Bạn có thể bắt đầu bằng cách nhấp nút "+ Tạo dự thảo mới" ở góc trên bên phải để soạn thảo và gửi thẩm định.'
                      : 'Hãy chuyển sang tab khác hoặc xóa bộ lọc để xem các văn bản đang có.'}
                  </p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-xs text-left">
                  <thead className="bg-surface border-b border-rule">
                    <tr>
                      <th className="px-4 py-3.5 text-dim font-semibold text-xs w-36 whitespace-nowrap">Mã văn bản</th>
                      <th className="px-4 py-3.5 text-dim font-semibold text-xs">Tiêu đề</th>
                      <th className="px-4 py-3.5 text-dim font-semibold text-xs w-40 whitespace-nowrap">Loại văn bản</th>
                      <th className="px-4 py-3.5 text-dim font-semibold text-xs w-36 whitespace-nowrap">Độ khẩn / Mật</th>
                      <th className="px-4 py-3.5 text-dim font-semibold text-xs w-40 whitespace-nowrap">Trạng thái</th>
                      <th className="px-4 py-3.5 text-dim font-semibold text-xs text-right w-64 min-w-[260px] whitespace-nowrap">Thao tác</th>
                    </tr>
                  </thead>
                  <tbody>
                    {paginatedDrafts.map((draft) => {
                      const docStatus = getDocumentStatus(draft)
                      return (
                        <tr
                          key={draft.id}
                          onClick={() => draft.id && setSelectedId(selectedId === draft.id ? null : draft.id)}
                          className={`border-b border-rule hover:bg-surface cursor-pointer transition-colors ${
                            selectedId === draft.id ? 'bg-brand/5' : ''
                          }`}
                          title="Nhấp vào dòng để xem chi tiết và bản xem trước của tệp"
                        >
                          <td className="px-4 py-3.5 font-mono tabular-nums text-brand text-xs font-semibold whitespace-nowrap">{draft.draftCode || draft.id}</td>
                          <td className="px-4 py-3.5 text-ink font-medium min-w-[220px] max-w-md">
                            <div className="line-clamp-2">{draft.title}</div>
                          </td>
                          <td className="px-4 py-3.5 text-dim whitespace-nowrap">{draft.documentTypeCd || '—'}</td>
                          <td className="px-4 py-3.5">
                            <span className="text-[11px] text-faint font-mono tabular-nums">
                              {draft.urgencyLevel || 'NORMAL'} / {draft.securityLevel || 'NORMAL'}
                            </span>
                          </td>
                          <td className="px-4 py-3.5">
                            <StatusBadge variant={getDraftStatusVariant(docStatus)}>
                              {DOCUMENT_STATUS_LABELS[docStatus] ?? draft.statusDescription ?? draft.status ?? 'Dự thảo'}
                            </StatusBadge>
                          </td>
                          <td className="px-4 py-3.5 text-right" onClick={(e) => e.stopPropagation()}>
                          <div className="flex items-center justify-end gap-3 whitespace-nowrap">
                            {(() => {
                              const status = getDocumentStatus(draft)
                              const actions = getAvailableDocumentActions(status, permissions.role)
                              const isInWorkflow = ['IN_REVIEW', 'SUBMITTED', 'PENDING_REVIEW', 'PENDING_APPROVAL', 'INITIAL_SIGNED', 'LEADER_REVIEW', 'APPROVED', 'PUBLISHED'].includes(status)
                              const canAuthorAction = permissions.canEdit(draft) || permissions.isOwner(draft)
                              return (
                                <>
                                  {isInWorkflow && (
                                    <Link
                                      to={`/documents/${draft.id}/workflow-actions`}
                                      className="text-brand hover:underline font-medium text-xs whitespace-nowrap"
                                      title="Xem tiến trình thẩm định và luồng phê duyệt"
                                    >
                                      Tiến trình
                                    </Link>
                                  )}
                                  {actions.includes('submit') && canAuthorAction && (
                                    <button
                                      type="button"
                                      onClick={() => setSubmitModalDoc(draft)}
                                      className="text-brand hover:underline font-semibold text-xs cursor-pointer whitespace-nowrap"
                                      title="Gửi trình duyệt văn bản này"
                                    >
                                      {status === 'REJECTED' || status === 'NEEDS_REVISION' ? 'Nộp lại' : 'Trình duyệt'}
                                    </button>
                                  )}
                                  {actions.includes('recall') && canAuthorAction && (
                                    <button
                                      type="button"
                                      onClick={() => draft.id && setRecallModalDoc({ id: draft.id, title: draft.title || '' })}
                                      className="text-warn hover:underline font-medium text-xs cursor-pointer whitespace-nowrap"
                                      title="Thu hồi văn bản về trạng thái dự thảo"
                                    >
                                      Thu hồi
                                    </button>
                                  )}
                                  {actions.includes('edit') && canAuthorAction && (
                                    <button
                                      type="button"
                                      onClick={() => handleEdit(draft)}
                                      className="text-dim hover:text-ink hover:underline font-medium text-xs cursor-pointer whitespace-nowrap"
                                    >
                                      Sửa
                                    </button>
                                  )}
                                  {actions.includes('delete') && canAuthorAction && (
                                    <button
                                      type="button"
                                      onClick={() => handleDeleteDraft(draft)}
                                      className="text-bad hover:underline font-medium text-xs cursor-pointer whitespace-nowrap"
                                      title="Xóa mềm dự thảo văn bản này"
                                    >
                                      Xóa
                                    </button>
                                  )}
                                </>
                              )
                            })()}
                          </div>
                        </td>
                      </tr>
                    )})}
                  </tbody>
                  </table>
                </div>
              )}

              <PaginationControls
                page={page}
                totalPages={totalPages}
                totalElements={filteredDrafts.length}
                pageSize={pageSize}
                onPageChange={setPage}
                onPageSizeChange={setPageSize}
                itemName="văn bản"
              />
            </div>
          </>
        )
      })()}

      {/* Cửa sổ slide-over tích hợp toàn diện hồ sơ văn bản (Đính kèm, Xem trước, Lịch sử, Luồng xử lý) */}
      <DocumentDetailDrawer
        documentId={selectedId}
        isOpen={Boolean(selectedId)}
        onClose={() => setSelectedId(null)}
        onReload={() => loadDrafts()}
        onEdit={(doc) => {
          setSelectedId(null)
          handleEdit(doc as unknown as DocumentDraft)
        }}
      />


      {submitModalDoc && submitModalDoc.id && (
        <SubmitApprovalModal
          documentId={submitModalDoc.id}
          documentTitle={submitModalDoc.title || ''}
          hasContentOrAttachment={Boolean(submitModalDoc.content?.toString().trim()) || (submitModalDoc.attachments?.length ?? 0) > 0}
          hasSummary={Boolean(submitModalDoc.summary?.toString().trim())}
          onClose={() => setSubmitModalDoc(null)}
          onSuccess={(msg) => {
            setSuccessMsg(msg)
            loadDrafts()
            emitDocumentChange()
          }}
        />
      )}

      {recallModalDoc && (
        <RecallApprovalModal
          documentId={recallModalDoc.id}
          documentTitle={recallModalDoc.title}
          onClose={() => setRecallModalDoc(null)}
          onSuccess={(msg) => {
            setSuccessMsg(msg)
            loadDrafts()
            emitDocumentChange()
          }}
        />
      )}

      {/* Hộp thoại xác nhận xóa dự thảo thay thế Modal.confirm */}
      <ConfirmModal
        open={Boolean(deleteConfirmDoc)}
        title="Xác nhận xóa dự thảo"
        description={`Bạn có chắc chắn muốn xóa dự thảo "${deleteConfirmDoc?.title || ''}" không? Hành động này sẽ xóa dự thảo và toàn bộ tệp đính kèm liên quan.`}
        confirmText="Xóa"
        cancelText="Hủy"
        variant="danger"
        loading={deleting}
        onConfirm={confirmDeleteDraft}
        onCancel={() => setDeleteConfirmDoc(null)}
      />
    </div>
  )
}
