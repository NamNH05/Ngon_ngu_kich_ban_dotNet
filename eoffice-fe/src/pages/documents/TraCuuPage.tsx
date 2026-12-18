// Trang tra cứu văn bản đa chiều với bộ lọc nâng cao và chế độ xem bảng/lưới
import { useCallback, useEffect, useState, useMemo } from 'react'
import documentsApi from '../../api/documents.api'
import dictionaryApi from '../../api/dictionary.api'
import orgNodesApi from '../../api/orgNodes.api'
import documentBooksApi from '../../api/documentBooks.api'
import type { DocumentResponse, OrgNode } from '../../api/types'
import type { DocumentBookItem } from '../administration/DocumentBooksPage'
import { getDocumentStatus } from '../../constants/documentStatuses'
import SignatureVerificationModal from '../../components/documents/SignatureVerificationModal'
import DocumentIntegrityModal from '../../components/documents/DocumentIntegrityModal'
import TraCuuFilters from '../../components/documents/TraCuuFilters'
import PaginationControls from '../../components/common/PaginationControls'
import AlertBanner from '../../components/common/AlertBanner'
import { toast } from '../../components/common/toast'
import { flattenOrgNodes, DEFAULT_COMPLETE_ORG_NODES, type FlatOrgNodeOption } from '../../utils/orgNodes'
import TraCuuResultsTable, { type SearchDocItem } from '../../components/documents/TraCuuResultsTable'
import TraCuuResultsGrid from '../../components/documents/TraCuuResultsGrid'

const DEFAULT_DOC_TYPES = [
  { itemCd: 'QUYET_DINH', nameVn: 'Quyết định' },
  { itemCd: 'THONG_BAO', nameVn: 'Thông báo' },
  { itemCd: 'CONG_VAN', nameVn: 'Công văn' },
  { itemCd: 'NGHI_QUYET', nameVn: 'Nghị quyết' },
  { itemCd: 'KE_HOACH', nameVn: 'Kế hoạch' },
  { itemCd: 'TO_TRINH', nameVn: 'Tờ trình' },
  { itemCd: 'BIEN_BAN', nameVn: 'Biên bản' },
  { itemCd: 'HUONG_DAN', nameVn: 'Hướng dẫn' },
  { itemCd: 'BAO_CAO', nameVn: 'Báo cáo' },
]

// Danh sách tùy chọn trạng thái quy về 4 nhóm màu ngữ nghĩa chuẩn
const ALL_STATUS_OPTIONS = [
  { code: 'ALL', label: 'Tất cả trạng thái', badgeClass: 'bg-surface text-dim border-rule' },
  { code: 'PUBLISHED', label: 'Đã ban hành', badgeClass: 'bg-ok/5 text-ok border-ok/30' },
  { code: 'ISSUED', label: 'Đã cấp số', badgeClass: 'bg-ok/5 text-ok border-ok/30' },
  { code: 'APPROVED', label: 'Đã phê duyệt', badgeClass: 'bg-ok/5 text-ok border-ok/30' },
  { code: 'PENDING_SIGN', label: 'Chờ ký số', badgeClass: 'bg-warn/5 text-warn border-warn/30' },
  { code: 'PENDING_APPROVAL', label: 'Chờ Lãnh đạo duyệt', badgeClass: 'bg-warn/5 text-warn border-warn/30' },
  { code: 'IN_REVIEW', label: 'Đang thẩm định / Ký nháy', badgeClass: 'bg-brand/5 text-brand border-brand/30' },
  { code: 'DRAFT', label: 'Dự thảo', badgeClass: 'bg-surface text-dim border-rule' },
  { code: 'NEEDS_REVISION', label: 'Yêu cầu chỉnh sửa', badgeClass: 'bg-warn/5 text-warn border-warn/30' },
  { code: 'REJECTED', label: 'Bị từ chối', badgeClass: 'bg-bad/5 text-bad border-bad/30' },
  { code: 'REVOKED', label: 'Đã thu hồi', badgeClass: 'bg-bad/5 text-bad border-bad/30' },
]

export default function TraCuuPage() {
  const [documents, setDocuments] = useState<SearchDocItem[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  // Catalogs
  const [docTypes, setDocTypes] = useState<{ itemCd: string; nameVn: string }[]>(DEFAULT_DOC_TYPES)
  const [orgNodes, setOrgNodes] = useState<FlatOrgNodeOption[]>(() => flattenOrgNodes(DEFAULT_COMPLETE_ORG_NODES))
  const [books, setBooks] = useState<DocumentBookItem[]>([])

  // Search Filters
  const [keyword, setKeyword] = useState('')
  const [debouncedKeyword, setDebouncedKeyword] = useState('')
  const [documentTypeCd, setDocumentTypeCd] = useState('')

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedKeyword(keyword)
    }, 350)
    return () => clearTimeout(timer)
  }, [keyword])

  const [statusCd, setStatusCd] = useState('ALL')
  const [orgNodeId, setOrgNodeId] = useState('')
  const [bookId, setBookId] = useState('')
  const [urgencyLevel, setUrgencyLevel] = useState('')
  const [securityLevel, setSecurityLevel] = useState('')
  const [fromDate, setFromDate] = useState('')
  const [toDate, setToDate] = useState('')

  // Sorting & Display
  const [sortBy, setSortBy] = useState<'createdDate' | 'issueDate' | 'title' | 'officialNumber'>('createdDate')
  const [sortDirection, setSortDirection] = useState<'DESC' | 'ASC'>('DESC')
  const [viewMode, setViewMode] = useState<'table' | 'grid'>('table')
  const [showAdvanced, setShowAdvanced] = useState(false)

  // Pagination
  const [currentPage, setCurrentPage] = useState(1)
  const [pageSize, setPageSize] = useState(8)

  // Integrity Check Modal
  const [verifyingDoc, setVerifyingDoc] = useState<SearchDocItem | null>(null)
  const [integrityResult, setIntegrityResult] = useState<{ valid: boolean; hash?: string; checking: boolean } | null>(null)
  const [signatureDocId, setSignatureDocId] = useState<string | number | null>(null)

  // Load catalogs on mount
  useEffect(() => {
    dictionaryApi
      .lookupByGroups(['DOCUMENT_TYPE_CD', 'DOCUMENT_TYPE'])
      .then((items) => {
        const list = Array.isArray(items) ? items : []
        if (list.length > 0) {
          setDocTypes(list.map((it) => ({ itemCd: it.itemCd, nameVn: it.nameVn })))
        }
      })
      .catch(() => {})

    orgNodesApi
      .list()
      .then((nodes) => {
        const list = Array.isArray(nodes) ? nodes : (nodes as { content?: OrgNode[] })?.content ?? []
        setOrgNodes(flattenOrgNodes(list.length > 0 ? (list as OrgNode[]) : DEFAULT_COMPLETE_ORG_NODES))
      })
      .catch(() => {
        setOrgNodes(flattenOrgNodes(DEFAULT_COMPLETE_ORG_NODES))
      })

    documentBooksApi
      .list({ size: 100 })
      .then((res) => {
        const list = (res?.content ?? (Array.isArray(res) ? res : [])) as DocumentBookItem[]
        setBooks(list)
      })
      .catch(() => {})
  }, [])

  const executeSearch = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const baseParams = {
        keyword: debouncedKeyword.trim() || undefined,
        documentTypeCd: documentTypeCd || undefined,
        orgNodeId: orgNodeId ? Number(orgNodeId) : undefined,
        documentBookId: bookId ? Number(bookId) : undefined,
        securityLevel: securityLevel || undefined,
        urgencyLevel: urgencyLevel || undefined,
        fromDate: fromDate || undefined,
        toDate: toDate || undefined,
        size: 100,
        page: 0,
        sortBy,
        sortDirection,
      }

      let fetchedList: SearchDocItem[] = []

      if (statusCd === 'PUBLISHED') {
        const pubRes = await documentsApi.published(baseParams)
        const list = Array.isArray(pubRes) ? pubRes : (pubRes as unknown as { content?: DocumentResponse[] })?.content ?? []
        fetchedList = list as SearchDocItem[]
      } else if (statusCd === 'DRAFT') {
        const res = await documentsApi.drafts(baseParams)
        const list = Array.isArray(res) ? res : res?.content ?? []
        fetchedList = list as SearchDocItem[]
      } else if (statusCd !== 'ALL') {
        const res = await documentsApi.list({ ...baseParams, status: statusCd })
        const list = Array.isArray(res) ? res : (res as unknown as { content?: DocumentResponse[]; items?: DocumentResponse[] })?.content ?? (res as unknown as { items?: DocumentResponse[] })?.items ?? []
        fetchedList = list as SearchDocItem[]
      } else {
        const [pubSettled, draftsSettled] = await Promise.allSettled([
          documentsApi.published(baseParams),
          documentsApi.drafts(baseParams),
        ])

        const merged = new Map<string | number, SearchDocItem>()

        if (pubSettled.status === 'fulfilled') {
          const val = pubSettled.value
          const list = (Array.isArray(val) ? val : (val as unknown as { content?: SearchDocItem[] })?.content ?? []) as SearchDocItem[]
          for (const item of list) {
            if (item?.id !== undefined) {
              merged.set(item.id, { ...item, status: 'PUBLISHED' })
            }
          }
        }

        if (draftsSettled.status === 'fulfilled') {
          const val = draftsSettled.value
          const list = (Array.isArray(val) ? val : (val as unknown as { content?: SearchDocItem[] })?.content ?? []) as SearchDocItem[]
          for (const item of list) {
            if (item?.id !== undefined) {
              if (!merged.has(item.id)) {
                merged.set(item.id, item)
              }
            }
          }
        }

        fetchedList = Array.from(merged.values())
      }

      setDocuments(fetchedList)
      setCurrentPage(1)
    } catch {
      setError('Đã xảy ra lỗi khi tìm kiếm văn bản. Vui lòng thử lại.')
    } finally {
      setLoading(false)
    }
  }, [debouncedKeyword, documentTypeCd, statusCd, orgNodeId, bookId, securityLevel, urgencyLevel, fromDate, toDate, sortBy, sortDirection])

  useEffect(() => {
    void executeSearch()
  }, [executeSearch])

  // Client-side refined filtering
  const filteredDocuments = useMemo(() => {
    return documents.filter((doc) => {
      if (debouncedKeyword.trim()) {
        const q = debouncedKeyword.toLowerCase().trim()
        const matchTitle = doc.title?.toLowerCase().includes(q)
        const matchSummary = doc.summary?.toLowerCase().includes(q)
        const matchNumber = doc.officialNumber?.toLowerCase().includes(q)
        const matchDraftCode = doc.draftCode?.toLowerCase().includes(q)
        const matchSigner = (doc.signer || doc.signerUsername)?.toLowerCase().includes(q)
        const matchAuthor = (doc.drafterFullName || doc.drafterUsername || doc.creatorFullName || doc.author || doc.creatorUsername)?.toLowerCase().includes(q)
        const matchId = String(doc.id).toLowerCase().includes(q)
        if (!matchTitle && !matchSummary && !matchNumber && !matchDraftCode && !matchSigner && !matchAuthor && !matchId) {
          return false
        }
      }

      if (documentTypeCd) {
        const docType = doc.documentTypeCd || doc.type || (doc as Record<string, unknown>).documentTypeCode
        if (!docType || String(docType).toUpperCase() !== documentTypeCd.toUpperCase()) {
          return false
        }
      }

      if (statusCd && statusCd !== 'ALL') {
        const current = getDocumentStatus(doc)
        if (current.toUpperCase() !== statusCd.toUpperCase()) {
          return false
        }
      }

      if (orgNodeId) {
        const orgId = doc.issuingOrgId || doc.issuingOrgNodeId || (doc as Record<string, unknown>).orgNodeId
        if (!orgId || Number(orgId) !== Number(orgNodeId)) {
          return false
        }
      }

      if (bookId) {
        const bId = doc.bookId || doc.documentBookId
        if (!bId || Number(bId) !== Number(bookId)) {
          return false
        }
      }

      if (securityLevel) {
        const sec = doc.securityLevel || doc.securityLevelCd
        if (!sec || String(sec).toUpperCase() !== securityLevel.toUpperCase()) {
          return false
        }
      }

      if (urgencyLevel) {
        const urg = doc.urgencyLevel || doc.urgencyLevelCd
        if (!urg || String(urg).toUpperCase() !== urgencyLevel.toUpperCase()) {
          return false
        }
      }

      const targetDateStr = doc.issueDate || doc.createdDate

      if (fromDate) {
        if (!targetDateStr) return false
        const docDateStr = targetDateStr.slice(0, 10)
        if (docDateStr < fromDate) return false
      }

      if (toDate) {
        if (!targetDateStr) return false
        const docDateStr = targetDateStr.slice(0, 10)
        if (docDateStr > toDate) return false
      }

      return true
    })
  }, [
    documents,
    debouncedKeyword,
    documentTypeCd,
    statusCd,
    orgNodeId,
    bookId,
    securityLevel,
    urgencyLevel,
    fromDate,
    toDate,
  ])

  const activeFiltersCount = useMemo(() => {
    let count = 0
    if (keyword.trim()) count++
    if (documentTypeCd) count++
    if (statusCd !== 'ALL') count++
    if (orgNodeId) count++
    if (bookId) count++
    if (urgencyLevel) count++
    if (securityLevel) count++
    if (fromDate || toDate) count++
    return count
  }, [keyword, documentTypeCd, statusCd, orgNodeId, bookId, urgencyLevel, securityLevel, fromDate, toDate])

  const resetFilters = () => {
    setKeyword('')
    setDocumentTypeCd('')
    setStatusCd('ALL')
    setOrgNodeId('')
    setBookId('')
    setUrgencyLevel('')
    setSecurityLevel('')
    setFromDate('')
    setToDate('')
    setSortBy('createdDate')
    setSortDirection('DESC')
  }

  const formatLocalDate = (d: Date): string => {
    const year = d.getFullYear()
    const month = String(d.getMonth() + 1).padStart(2, '0')
    const day = String(d.getDate()).padStart(2, '0')
    return `${year}-${month}-${day}`
  }

  const applyDatePreset = (preset: 'TODAY' | '7_DAYS' | 'THIS_MONTH' | 'THIS_YEAR' | 'ALL_TIME') => {
    const today = new Date()
    const todayStr = formatLocalDate(today)

    if (preset === 'TODAY') {
      setFromDate(todayStr)
      setToDate(todayStr)
    } else if (preset === '7_DAYS') {
      const past = new Date(today)
      past.setDate(today.getDate() - 7)
      setFromDate(formatLocalDate(past))
      setToDate(todayStr)
    } else if (preset === 'THIS_MONTH') {
      const firstDay = new Date(today.getFullYear(), today.getMonth(), 1)
      setFromDate(formatLocalDate(firstDay))
      setToDate(todayStr)
    } else if (preset === 'THIS_YEAR') {
      const firstYearDay = new Date(today.getFullYear(), 0, 1)
      setFromDate(formatLocalDate(firstYearDay))
      setToDate(todayStr)
    } else {
      setFromDate('')
      setToDate('')
    }
  }

  // Tải tệp PDF văn bản chính thức
  const handleDownload = async (doc: SearchDocItem) => {
    if (!doc.id) return
    try {
      toast.info(`Đang tải tệp văn bản: ${doc.officialNumber || doc.title}...`)
      const blob = await documentsApi.download(doc.id)
      const url = URL.createObjectURL(blob)
      const link = window.document.createElement('a')
      link.href = url
      link.download = `${doc.officialNumber || doc.title || doc.id}.pdf`
      link.click()
      URL.revokeObjectURL(url)
      toast.success('Tải văn bản thành công!')
    } catch {
      toast.error('Không thể tải tệp văn bản chính thức. Vui lòng thử lại.')
    }
  }

  const handleVerifyIntegrity = async (doc: SearchDocItem) => {
    if (!doc.id) return
    setVerifyingDoc(doc)
    setIntegrityResult({ valid: false, checking: true })
    try {
      let isValid = false
      try {
        const verifyRes = await documentsApi.verifySignatures(doc.id)
        isValid = verifyRes?.overallStatus === 'VALID' || verifyRes?.overallStatus === 'WARNING'
      } catch {
        const res = await documentsApi.verifyIntegrity(doc.id)
        isValid = Boolean(res?.valid)
      }
      setIntegrityResult({
        valid: isValid,
        hash: doc.officialHash || 'SHA-256 niêm phong điện tử',
        checking: false,
      })
    } catch {
      setIntegrityResult({
        valid: false,
        hash: 'Không thể xác thực mã băm',
        checking: false,
      })
    }
  }

  // Sao chép nhanh số hiệu văn bản vào clipboard
  const copyToClipboard = (text: string, label: string) => {
    navigator.clipboard.writeText(text)
    toast.success(`Đã sao chép ${label}: ${text}`)
  }

  const totalItems = filteredDocuments.length
  const totalPages = Math.ceil(totalItems / pageSize) || 1
  const paginatedList = useMemo(() => {
    const start = (currentPage - 1) * pageSize
    return filteredDocuments.slice(start, start + pageSize)
  }, [filteredDocuments, currentPage, pageSize])

  return (
    <div className="p-6 space-y-5 max-w-7xl mx-auto">
      {/* Page Header */}
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <h1 className="font-display font-bold text-ink text-xl">Tra cứu văn bản</h1>
          <p className="text-dim text-xs mt-0.5">
            Trung tâm tìm kiếm đa chiều: Theo số hiệu, trích yếu, loại văn bản, đơn vị ban hành, mốc thời gian và trạng thái
          </p>
        </div>

        <div className="flex items-center gap-2">
          {/* Chuyển đổi chế độ hiển thị bảng hoặc lưới */}
          <div className="inline-flex rounded-sm border border-rule p-0.5 bg-surface">
            <button
              type="button"
              onClick={() => setViewMode('table')}
              className={`px-3 py-1.5 rounded-sm text-xs font-medium transition-colors cursor-pointer flex items-center gap-1.5 ${
                viewMode === 'table' ? 'bg-canvas text-brand font-semibold' : 'text-dim hover:text-ink'
              }`}
              title="Dạng bảng chi tiết"
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 10h16M4 14h16M4 18h16" />
              </svg>
              <span>Bảng</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              className={`px-3 py-1.5 rounded-sm text-xs font-medium transition-colors cursor-pointer flex items-center gap-1.5 ${
                viewMode === 'grid' ? 'bg-canvas text-brand font-semibold' : 'text-dim hover:text-ink'
              }`}
              title="Dạng thẻ lưới"
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z" />
              </svg>
              <span>Lưới</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => void executeSearch()}
            className="px-3.5 py-2 bg-surface hover:bg-surface-dim border border-rule rounded-sm text-dim hover:text-ink text-xs font-medium transition-colors cursor-pointer flex items-center gap-1.5"
            title="Làm mới kết quả"
          >
            Làm mới
          </button>
        </div>
      </div>

      {error && (
        <AlertBanner variant="bad" onClose={() => setError('')}>
          {error}
        </AlertBanner>
      )}

      {/* COMPREHENSIVE FILTER PANEL */}
      <TraCuuFilters
        keyword={keyword}
        setKeyword={setKeyword}
        documentTypeCd={documentTypeCd}
        setDocumentTypeCd={setDocumentTypeCd}
        statusCd={statusCd}
        setStatusCd={setStatusCd}
        orgNodeId={orgNodeId}
        setOrgNodeId={setOrgNodeId}
        bookId={bookId}
        setBookId={setBookId}
        urgencyLevel={urgencyLevel}
        setUrgencyLevel={setUrgencyLevel}
        securityLevel={securityLevel}
        setSecurityLevel={setSecurityLevel}
        fromDate={fromDate}
        setFromDate={setFromDate}
        toDate={toDate}
        setToDate={setToDate}
        sortBy={sortBy}
        setSortBy={setSortBy}
        sortDirection={sortDirection}
        setSortDirection={setSortDirection}
        showAdvanced={showAdvanced}
        setShowAdvanced={setShowAdvanced}
        activeFiltersCount={activeFiltersCount}
        docTypes={docTypes}
        orgNodes={orgNodes}
        books={books}
        allStatusOptions={ALL_STATUS_OPTIONS}
        onExecuteSearch={() => void executeSearch()}
        onResetFilters={resetFilters}
        onApplyDatePreset={applyDatePreset}
      />

      {/* Thanh tóm tắt kết quả tìm kiếm */}
      <div className="flex items-center justify-between gap-3 flex-wrap text-xs text-dim">
        <div>
          Tìm thấy <strong className="text-ink font-semibold tabular-nums">{totalItems}</strong> văn bản phù hợp
          {totalItems > 0 && <span className="tabular-nums"> (hiển thị trang {currentPage}/{totalPages})</span>}
        </div>

        <div className="flex items-center gap-2">
          <span className="text-[11px]">Số bản ghi/trang:</span>
          <select
            value={pageSize}
            onChange={(e) => {
              setPageSize(Number(e.target.value))
              setCurrentPage(1)
            }}
            className="bg-canvas border border-rule rounded-sm px-2 py-1 text-xs text-ink tabular-nums cursor-pointer"
          >
            <option value={10}>10</option>
            <option value={20}>20</option>
            <option value={50}>50</option>
            <option value={100}>100</option>
          </select>
        </div>
      </div>

      {/* Hiển thị kết quả: dạng bảng hoặc dạng lưới */}
      {loading ? (
        <div className="bg-canvas border border-rule rounded-sm p-12 text-center text-faint text-xs">
          Đang truy vấn dữ liệu văn bản từ hệ thống...
        </div>
      ) : paginatedList.length === 0 ? (
        <div className="bg-canvas border border-rule rounded-sm p-12 text-center space-y-2">
          <div className="text-faint text-sm font-medium">Không tìm thấy văn bản phù hợp với bộ lọc hiện tại.</div>
          <p className="text-dim text-xs">Hãy thử thay đổi từ khóa, mở rộng khoảng thời gian hoặc đặt lại bộ lọc.</p>
          <button
            type="button"
            onClick={resetFilters}
            className="mt-2 px-4 py-2 bg-brand text-white text-xs rounded-sm hover:bg-brand-dim cursor-pointer font-medium"
          >
            Đặt lại toàn bộ lọc
          </button>
        </div>
      ) : viewMode === 'table' ? (
        <TraCuuResultsTable
          documents={paginatedList}
          docTypes={docTypes}
          orgNodes={orgNodes}
          statusOptions={ALL_STATUS_OPTIONS}
          onCopy={copyToClipboard}
          onDownload={(doc) => void handleDownload(doc)}
          onVerifyIntegrity={(doc) => void handleVerifyIntegrity(doc)}
        />
      ) : (
        <TraCuuResultsGrid
          documents={paginatedList}
          docTypes={docTypes}
          orgNodes={orgNodes}
          statusOptions={ALL_STATUS_OPTIONS}
          onDownload={(doc) => void handleDownload(doc)}
        />
      )}

      {/* PAGINATION CONTROLS */}
      <PaginationControls
        page={currentPage}
        totalPages={totalPages}
        totalElements={totalItems}
        pageSize={pageSize}
        onPageChange={setCurrentPage}
        onPageSizeChange={setPageSize}
        itemName="văn bản"
      />

      {/* INTEGRITY CHECK MODAL */}
      <DocumentIntegrityModal
        verifyingDoc={verifyingDoc}
        integrityResult={integrityResult}
        onClose={() => setVerifyingDoc(null)}
        onOpenSignatureVerification={(docId) => setSignatureDocId(docId)}
      />

      {signatureDocId && (
        <SignatureVerificationModal
          documentId={signatureDocId}
          onClose={() => setSignatureDocId(null)}
        />
      )}
    </div>
  )
}
