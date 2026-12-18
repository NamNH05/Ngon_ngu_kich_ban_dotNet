// Trang quản lý sổ văn bản và lịch sử văn bản đã vào sổ
import { useEffect, useState } from 'react'
import documentBooksApi from '../../api/documentBooks.api'
import documentsApi from '../../api/documents.api'
import dictionaryApi from '../../api/dictionary.api'
import orgNodesApi from '../../api/orgNodes.api'
import type { DictionaryItem, DocumentResponse, OrgNode } from '../../api/types'
import ConfirmModal from '../../components/common/ConfirmModal'
import StatusBadge from '../../components/common/StatusBadge'
import { toast } from '../../components/common/toast'
import { usePermissions } from '../../hooks/usePermissions'
import { flattenOrgNodes, DEFAULT_COMPLETE_ORG_NODES, type FlatOrgNodeOption } from '../../utils/orgNodes'
import DocumentBookModal, { type BookFormData } from '../../components/administration/DocumentBookModal'
import DocumentBookAssignedTable from '../../components/administration/DocumentBookAssignedTable'
import DocumentBookDetailDrawer from '../../components/administration/DocumentBookDetailDrawer'

const NUMBER_PATTERN_REGEX = /^\{NUM\}\/[A-Za-z0-9À-ỹ]+-[A-Za-z0-9À-ỹ]+$/u

export interface DocumentBookItem {
  id: number
  bookCode: string
  bookName?: string
  name?: string
  year: number
  bookLevel?: number
  level?: number
  documentTypeId?: number
  orgNodeId?: number
  orgNodeName?: string
  currentNumber: number
  currentNum?: number
  maxNumber?: number
  maxNum?: number
  numberPattern: string
  isClosed: boolean
  deleteFlg?: boolean
  createdDate?: string
  updatedDate?: string
}

export interface AssignedDocItem {
  id: string | number
  documentNumber: string
  title: string
  bookId: number | string
  bookName?: string
  bookCode?: string
  effectiveDate: string
  signer?: string
  department?: string
  status?: string
  createdDate?: string
}

const emptyForm: BookFormData = {
  bookCode: '',
  bookName: '',
  year: new Date().getFullYear(),
  numberPattern: '{NUM}/QD-DHDL',
  bookLevel: 1,
  orgNodeId: 0,
  documentTypeId: 0,
}

// Component chính trang quản lý sổ văn bản
export default function DocumentBooksPage() {
  const permissions = usePermissions()
  const [books, setBooks] = useState<DocumentBookItem[]>([])
  const [assignedDocs, setAssignedDocs] = useState<AssignedDocItem[]>([])
  const [documentTypes, setDocumentTypes] = useState<DictionaryItem[]>([])
  const [orgNodes, setOrgNodes] = useState<FlatOrgNodeOption[]>(() => flattenOrgNodes(DEFAULT_COMPLETE_ORG_NODES))
  const [selected, setSelected] = useState<DocumentBookItem | null>(null)
  const [loading, setLoading] = useState(true)
  const [configOpen, setConfigOpen] = useState(false)
  const [editingBook, setEditingBook] = useState<DocumentBookItem | null>(null)
  const [bookForm, setBookForm] = useState<BookFormData>(emptyForm)
  const [deleteTarget, setDeleteTarget] = useState<DocumentBookItem | null>(null)
  const [deleting, setDeleting] = useState(false)

  // Tab điều hướng: 'BOOKS' | 'ASSIGNED'
  const [activeTab, setActiveTab] = useState<'BOOKS' | 'ASSIGNED'>('BOOKS')
  const [assignedSearch, setAssignedSearch] = useState('')
  const [filterBookId, setFilterBookId] = useState<string>('ALL')

  // Phân trang cho tab Sổ và tab Đã vào sổ
  const [booksPage, setBooksPage] = useState(1)
  const [booksPageSize, setBooksPageSize] = useState(8)
  const [assignedPage, setAssignedPage] = useState(1)
  const [assignedPageSize, setAssignedPageSize] = useState(8)

  // Tải danh sách sổ văn bản, loại văn bản, đơn vị và văn bản đã vào sổ
  const load = async () => {
    setLoading(true)
    try {
      const [bookData, dictData, orgData, assignedData] = await Promise.all([
        documentBooksApi.list({ size: 100 }),
        dictionaryApi.lookupByGroups(['DOCUMENT_TYPE_CD', 'DOCUMENT_TYPE']).catch(() => dictionaryApi.list({ groupCd: 'DOCUMENT_TYPE_CD', size: 100 })),
        orgNodesApi.list().catch(() => []),
        documentsApi.published().catch(() => [] as DocumentResponse[]),
      ])

      const loadedBooks = (bookData?.content ?? (Array.isArray(bookData) ? bookData : [])) as DocumentBookItem[]
      setBooks(loadedBooks)

      const assignedList = (Array.isArray(assignedData) ? assignedData : ((assignedData as unknown as { content?: unknown[] })?.content ?? [])) as AssignedDocItem[]
      setAssignedDocs(Array.isArray(assignedList) ? assignedList : [])

      const rawTypes = Array.isArray(dictData) ? dictData : (dictData as { content?: DictionaryItem[] })?.content ?? []
      if (rawTypes.length > 0) setDocumentTypes(rawTypes as DictionaryItem[])

      const rawNodes = Array.isArray(orgData) ? orgData : (orgData as { content?: OrgNode[] })?.content ?? []
      setOrgNodes(flattenOrgNodes(rawNodes.length > 0 ? (rawNodes as OrgNode[]) : DEFAULT_COMPLETE_ORG_NODES))
    } catch (err: unknown) {
      const status = (err as { response?: { status?: number } })?.response?.status
      const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message
      if (status === 403) {
        toast.error('Bạn không có quyền truy cập dữ liệu Sổ văn bản (403 Forbidden).')
      } else {
        toast.error(msg || 'Không thể tải dữ liệu sổ văn bản.')
      }
    } finally {
      setLoading(false)
    }
  }

  // Nạp danh sách văn bản đã cấp số theo sổ được chọn
  const loadAssignedDocs = async (bookId: string, search = '') => {
    try {
      let rawData: unknown
      if (bookId !== 'ALL' && bookId) {
        rawData = await documentBooksApi.getAssignedDocumentsByBookId(bookId, {
          page: 1,
          size: 100,
          keyword: search.trim() || undefined,
        })
      } else {
        rawData = await documentsApi.published({
          page: 1,
          size: 100,
          keyword: search.trim() || undefined,
        })
      }
      const rawList = (rawData as { content?: AssignedDocItem[] })?.content ?? (Array.isArray(rawData) ? rawData : [])
      const mapped = (Array.isArray(rawList) ? rawList : []).map((doc: Record<string, unknown>) => ({
        id: (doc.id ?? '') as string | number,
        documentNumber: (doc.officialNumber || doc.documentNumber || doc.number || '') as string,
        title: (doc.title || '') as string,
        bookId: (doc.documentBookId || doc.bookId || bookId) as number | string,
        bookName: (doc.documentBookName || doc.bookName) as string,
        bookCode: (doc.documentBookCode || doc.bookCode) as string,
        effectiveDate: (doc.effectiveDate || doc.issueDate || '') as string,
        signer: (doc.signer || doc.creatorFullName || '') as string,
        department: (doc.issuingOrgNodeName || doc.department || '') as string,
        status: (doc.statusDescription || doc.status || 'Đã vào sổ') as string,
        createdDate: (doc.createdDate || '') as string,
      })) as AssignedDocItem[]
      setAssignedDocs(mapped)
    } catch {
      // Giữ danh sách hiện tại nếu tải lại thất bại
    }
  }

  useEffect(() => {
    void load()
  }, [])

  useEffect(() => {
    if (activeTab === 'ASSIGNED') {
      void loadAssignedDocs(filterBookId, assignedSearch)
    }
  }, [activeTab, filterBookId, assignedSearch])

  const openCreate = () => {
    setEditingBook(null)
    setBookForm({
      ...emptyForm,
      documentTypeId: documentTypes[0]?.id || 0,
      orgNodeId: orgNodes[0]?.id || 0,
    })
    setConfigOpen(true)
  }

  const openEdit = (book: DocumentBookItem) => {
    setEditingBook(book)
    setBookForm({
      bookCode: book.bookCode ?? '',
      bookName: book.bookName ?? book.name ?? '',
      year: book.year ?? new Date().getFullYear(),
      numberPattern: book.numberPattern ?? '{NUM}/QD-DHDL',
      bookLevel: book.bookLevel ?? book.level ?? 1,
      orgNodeId: book.orgNodeId ?? (orgNodes[0]?.id || 1),
      documentTypeId: book.documentTypeId ?? (documentTypes[0]?.id || 1),
    })
    setConfigOpen(true)
  }

  const showDetail = async (book: DocumentBookItem) => {
    try {
      const data = await documentBooksApi.getById(book.id)
      setSelected(data as DocumentBookItem)
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message
      toast.error(msg || 'Không thể tải chi tiết sổ.')
    }
  }

  // Xóa sổ văn bản sau khi xác nhận qua ConfirmModal
  const handleConfirmDelete = async () => {
    if (!deleteTarget) return
    setDeleting(true)
    try {
      await documentBooksApi.delete(deleteTarget.id)
      setBooks((prev) => prev.filter((b) => b.id !== deleteTarget.id))
      setSelected(null)
      setDeleteTarget(null)
      toast.success('Đã xóa sổ thành công.')
    } catch (err: unknown) {
      const resp = (err as { response?: { status?: number; data?: { message?: string } } })?.response
      if (resp?.status === 403) {
        toast.error('Lỗi 403 (FORBIDDEN): Bạn không có quyền xóa Sổ văn bản (yêu cầu quyền ADMIN).')
      } else {
        const msg = resp?.data?.message
        toast.error(msg || 'Không thể xóa sổ.')
      }
    } finally {
      setDeleting(false)
    }
  }

  // Lưu cấu hình tạo mới hoặc cập nhật sổ văn bản
  const saveBook = async () => {
    if (!bookForm.bookName.trim() || (!editingBook && !bookForm.bookCode.trim())) {
      toast.warning('Vui lòng điền đủ Mã sổ và Tên sổ.')
      return
    }
    if (!bookForm.documentTypeId || !bookForm.orgNodeId) {
      toast.warning('Vui lòng chọn Loại văn bản và Đơn vị quản lý.')
      return
    }
    const cleanPattern = bookForm.numberPattern.trim()
    if (!NUMBER_PATTERN_REGEX.test(cleanPattern)) {
      toast.warning('Mẫu số văn bản phải đúng định dạng {NUM}/MÃ-ĐƠNVỊ (ví dụ: {NUM}/QĐ-ĐHEPU, {NUM}/TB-CNTT hoặc {NUM}/QĐ-K-CNTT).')
      return
    }
    try {
      const payload = {
        bookCode: bookForm.bookCode.trim().toUpperCase(),
        bookName: bookForm.bookName.trim(),
        year: Number(bookForm.year),
        numberPattern: cleanPattern,
        bookLevel: Number(bookForm.bookLevel),
        orgNodeId: Number(bookForm.orgNodeId),
        documentTypeId: Number(bookForm.documentTypeId),
      }
      if (editingBook) {
        await documentBooksApi.update(editingBook.id, {
          bookName: payload.bookName,
          numberPattern: payload.numberPattern,
        })
        setBooks((prev) =>
          prev.map((b) =>
            b.id === editingBook.id
              ? {
                  ...b,
                  bookName: payload.bookName,
                  name: payload.bookName,
                  numberPattern: payload.numberPattern,
                }
              : b
          )
        )
        toast.success('Đã cập nhật sổ thành công.')
      } else {
        const created = await documentBooksApi.create(payload)
        const newBookItem = ((created as { data?: DocumentBookItem })?.data ?? created ?? {
          id: Date.now(),
          ...payload,
          currentNumber: 0,
          currentNum: 0,
          isClosed: false,
          createdDate: new Date().toISOString(),
        }) as DocumentBookItem
        setBooks((prev) => [newBookItem, ...prev.filter((b) => b.id !== newBookItem.id)])
        toast.success('Đã tạo sổ mới thành công.')
      }
      setConfigOpen(false)
      setEditingBook(null)
    } catch (err: unknown) {
      const resp = (err as { response?: { status?: number; data?: { errorCode?: string; message?: string } } })?.response
      const errData = resp?.data
      const status = resp?.status
      if (errData?.errorCode === 'DOCUMENT_BOOK_CODE_EXISTS') {
        toast.error('Lỗi: Mã sổ văn bản đã tồn tại trong hệ thống (DOCUMENT_BOOK_CODE_EXISTS).')
      } else if (errData?.errorCode === 'DOCUMENT_BOOK_DUPLICATE') {
        toast.error('Lỗi: Trùng sổ cho năm, đơn vị và loại văn bản này (DOCUMENT_BOOK_DUPLICATE).')
      } else if (errData?.errorCode === 'CONFLICT' || status === 409) {
        toast.error(`Lỗi xung đột dữ liệu (409 Conflict): ${errData?.message || 'Vi phạm ràng buộc dữ liệu hoặc trùng mã sổ/mẫu số.'}`)
      } else if (status === 403 || errData?.errorCode === 'FORBIDDEN') {
        toast.error('Lỗi 403 (FORBIDDEN): Backend hiện giới hạn quyền tạo/sửa Sổ văn bản cho Quản trị viên (ADMIN).')
      } else {
        const msg = errData?.message || (err as Error)?.message || 'Không thể lưu thông tin sổ.'
        toast.error(`Lỗi: ${msg}`)
      }
    }
  }

  // Tự động gợi ý mẫu số hiệu khi thay đổi cấp sổ, loại văn bản hoặc đơn vị
  const updateNumberPattern = (changes: Partial<BookFormData>) => {
    const next = { ...bookForm, ...changes }
    let targetOrgId = Number(next.orgNodeId)
    if (next.bookLevel === 2 && (!targetOrgId || targetOrgId === 5001)) {
      const childOrg = orgNodes.find((u) => u.id !== 5001)
      if (childOrg) {
        targetOrgId = childOrg.id
        next.orgNodeId = childOrg.id
      }
    }
    const documentType = documentTypes.find((item) => item.id === Number(next.documentTypeId))
    const orgNode = orgNodes.find((item) => item.id === targetOrgId)
    const typeCode = (documentType?.itemCd || 'QD').replace(/[^A-Za-z0-9À-ỹ]/g, '') || 'QD'
    const orgCode = next.bookLevel === 2
      ? ((orgNode?.code || 'CNTT').replace(/[^A-Za-z0-9À-ỹ]/g, '') || 'CNTT')
      : 'DHEPU'
    setBookForm({ ...next, orgNodeId: targetOrgId, numberPattern: `{NUM}/${typeCode}-${orgCode}` })
  }

  // Đóng hoặc mở lại sổ văn bản
  const toggleBook = async (book: DocumentBookItem) => {
    try {
      await documentBooksApi[book.isClosed ? 'reopen' : 'close'](book.id)
      setBooks((prev) => prev.map((b) => (b.id === book.id ? { ...b, isClosed: !b.isClosed } : b)))
      toast.success(book.isClosed ? 'Đã mở lại sổ.' : 'Đã đóng sổ.')
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message
      toast.error(msg || 'Không thể thay đổi trạng thái sổ.')
    }
  }

  const booksTotalPages = Math.ceil(books.length / booksPageSize) || 1
  const paginatedBooks = books.slice((booksPage - 1) * booksPageSize, booksPage * booksPageSize)

  return (
    <div className="p-6 space-y-5">
      {/* Tiêu đề trang */}
      <div className="flex items-start justify-between gap-3 flex-wrap">
        <div>
          <h1 className="font-display font-bold text-ink text-xl">Quản lý Sổ văn bản</h1>
          <p className="text-dim text-xs mt-0.5">
            Quản lý danh mục các cuốn sổ văn bản, mở/đóng sổ và theo dõi lịch sử văn bản đã vào sổ
          </p>
        </div>
        {permissions.canManageDocumentBooks && (
          <button
            type="button"
            onClick={openCreate}
            className="bg-brand hover:bg-brand-dim text-white text-xs px-4 py-2 rounded-sm font-medium cursor-pointer transition-colors"
          >
            + Tạo sổ mới
          </button>
        )}
      </div>

      {/* Thẻ thống kê tổng quan */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <div
          onClick={() => setActiveTab('BOOKS')}
          className={`p-3.5 rounded-sm border cursor-pointer transition-colors ${
            activeTab === 'BOOKS' ? 'bg-brand/5 border-brand/40' : 'bg-canvas border-rule hover:border-brand/30'
          }`}
        >
          <div className="text-dim text-xs font-medium">Tổng sổ văn bản</div>
          <div className="text-xl font-bold font-mono tabular-nums text-ink mt-1">{books.length}</div>
          <div className="text-xs text-ok mt-0.5 font-medium tabular-nums">{books.filter((b) => !b.isClosed).length} sổ đang mở</div>
        </div>

        <div
          onClick={() => setActiveTab('ASSIGNED')}
          className={`p-3.5 rounded-sm border cursor-pointer transition-colors ${
            activeTab === 'ASSIGNED' ? 'bg-ok/5 border-ok/40' : 'bg-canvas border-rule hover:border-ok/30'
          }`}
        >
          <div className="text-dim text-xs font-medium">Văn bản đã vào sổ</div>
          <div className="text-xl font-bold font-mono tabular-nums text-ok mt-1">{assignedDocs.length}</div>
          <div className="text-xs text-dim mt-0.5">Đã cấp số & ban hành</div>
        </div>

        <div className="p-3.5 rounded-sm border border-rule bg-canvas">
          <div className="text-dim text-xs font-medium">Sổ đang hoạt động</div>
          <div className="text-xl font-bold font-mono tabular-nums text-ink mt-1">{books.filter((b) => !b.isClosed).length}</div>
          <div className="text-xs text-dim mt-0.5">Sẵn sàng cấp số khi phát hành</div>
        </div>

        <div className="p-3.5 rounded-sm border border-rule bg-canvas">
          <div className="text-dim text-xs font-medium">Năm công tác</div>
          <div className="text-xl font-bold font-mono tabular-nums text-brand mt-1">{new Date().getFullYear()}</div>
          <div className="text-xs text-dim mt-0.5">Trường ĐH Điện Lực</div>
        </div>
      </div>

      {/* Thanh chuyển tab */}
      <div className="flex items-center justify-between border-b border-rule pb-2 flex-wrap gap-2">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setActiveTab('BOOKS')}
            className={`px-4 py-2 rounded-sm text-xs font-medium transition-colors cursor-pointer flex items-center gap-2 ${
              activeTab === 'BOOKS' ? 'bg-brand text-white' : 'text-dim hover:text-ink bg-surface border border-rule'
            }`}
          >
            <span>Danh mục sổ văn bản</span>
            <span
              className={`text-xs font-mono tabular-nums px-1.5 py-0.5 rounded-sm ${
                activeTab === 'BOOKS' ? 'bg-canvas/20 text-white' : 'bg-surface-dim text-dim'
              }`}
            >
              {books.length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('ASSIGNED')}
            className={`px-4 py-2 rounded-sm text-xs font-medium transition-colors cursor-pointer flex items-center gap-2 ${
              activeTab === 'ASSIGNED' ? 'bg-ok text-white' : 'text-dim hover:text-ink bg-surface border border-rule'
            }`}
          >
            <span>Lịch sử văn bản đã vào sổ</span>
            <span
              className={`text-xs font-mono tabular-nums px-1.5 py-0.5 rounded-sm ${
                activeTab === 'ASSIGNED' ? 'bg-canvas text-ok font-semibold' : 'bg-surface-dim text-dim'
              }`}
            >
              {assignedDocs.length}
            </span>
          </button>
        </div>
      </div>

      {/* TAB 1: SỔ VĂN BẢN */}
      {activeTab === 'BOOKS' && (
        <section className="bg-canvas border border-rule rounded-sm overflow-hidden">
          <div className="p-4 border-b border-rule flex items-center justify-between">
            <div>
              <h2 className="text-ink font-semibold text-sm">Danh mục sổ văn bản</h2>
              <p className="text-dim text-xs">Quản lý cấu hình các cuốn sổ, theo dõi dải số hiện tại và trạng thái đóng/mở</p>
            </div>
            <span className="text-dim text-xs tabular-nums">{books.length} sổ văn bản</span>
          </div>

          <div className="overflow-x-auto">
            {loading ? (
              <p className="p-8 text-center text-faint text-xs">Đang tải danh sách sổ...</p>
            ) : (
              <table className="w-full min-w-[980px] text-left text-xs">
                <thead className="bg-surface border-b border-rule text-dim font-medium">
                  <tr>
                    {['Mã sổ', 'Tên sổ văn bản', 'Cấp sổ', 'Năm', 'Số hiện tại', 'Mẫu số hiệu', 'Trạng thái', 'Thao tác'].map((title) => (
                      <th key={title} className="px-4 py-3">
                        {title}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-rule/60">
                  {paginatedBooks.map((book) => (
                    <tr key={book.id} className="hover:bg-surface/60 transition-colors">
                      <td className="px-4 py-3 font-mono font-medium text-brand">{book.bookCode ?? '-'}</td>
                      <td className="px-4 py-3 text-ink font-medium max-w-xs">{book.bookName ?? book.name}</td>
                      <td className="px-4 py-3">
                        <span className="font-mono tabular-nums text-xs text-dim bg-surface px-2 py-0.5 rounded-sm border border-rule">
                          Cấp {book.bookLevel ?? book.level ?? 1}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-dim font-mono tabular-nums">{book.year ?? '-'}</td>
                      <td className="px-4 py-3">
                        <span className="font-mono tabular-nums font-bold text-sm text-brand bg-brand/5 border border-brand/20 px-2 py-0.5 rounded-sm">
                          {book.currentNumber ?? book.currentNum ?? 0}
                        </span>
                      </td>
                      <td className="px-4 py-3 font-mono text-xs text-dim">{book.numberPattern ?? '-'}</td>
                      <td className="px-4 py-3">
                        <StatusBadge variant={book.isClosed ? 'neutral' : 'ok'}>
                          {book.isClosed ? 'Đã đóng' : 'Đang dùng'}
                        </StatusBadge>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <button type="button" onClick={() => void showDetail(book)} className="text-dim hover:text-ink text-xs cursor-pointer">
                            Chi tiết
                          </button>
                          {permissions.canManageDocumentBooks && (
                            <>
                              <button type="button" onClick={() => openEdit(book)} className="text-brand hover:underline text-xs cursor-pointer">
                                Sửa
                              </button>
                              <button type="button" onClick={() => void toggleBook(book)} className="text-warn hover:underline text-xs cursor-pointer">
                                {book.isClosed ? 'Mở lại' : 'Đóng'}
                              </button>
                              <button type="button" onClick={() => setDeleteTarget(book)} className="text-bad hover:underline text-xs cursor-pointer">
                                Xóa
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>

          {books.length > 0 && (
            <div className="px-4 py-3 bg-surface border-t border-rule flex flex-wrap items-center justify-between gap-3 text-xs">
              <div className="flex items-center gap-3 text-dim">
                <span className="tabular-nums">
                  Hiển thị <strong className="text-ink font-mono">{(booksPage - 1) * booksPageSize + 1}</strong> –{' '}
                  <strong className="text-ink font-mono">{Math.min(booksPage * booksPageSize, books.length)}</strong> trong tổng số{' '}
                  <strong className="text-ink font-mono">{books.length}</strong> sổ văn bản
                </span>
                <div className="flex items-center gap-1.5 border-l border-rule pl-3">
                  <span className="text-xs text-dim">Số bản ghi/trang:</span>
                  <select
                    value={booksPageSize}
                    onChange={(e) => {
                      setBooksPageSize(Number(e.target.value))
                      setBooksPage(1)
                    }}
                    className="bg-canvas border border-rule rounded-sm px-2 py-0.5 text-xs text-ink cursor-pointer"
                  >
                    <option value={8}>8</option>
                    <option value={12}>12</option>
                    <option value={16}>16</option>
                    <option value={24}>24</option>
                  </select>
                </div>
              </div>

              <div className="flex items-center gap-1">
                <button
                  type="button"
                  disabled={booksPage <= 1}
                  onClick={() => setBooksPage(1)}
                  className="px-2 py-1 rounded-sm border border-rule bg-canvas text-dim hover:text-ink disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer text-xs"
                  title="Trang đầu"
                >
                  «
                </button>
                <button
                  type="button"
                  disabled={booksPage <= 1}
                  onClick={() => setBooksPage((p) => Math.max(1, p - 1))}
                  className="px-2.5 py-1 rounded-sm border border-rule bg-canvas text-dim hover:text-ink disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer text-xs"
                >
                  Trước
                </button>
                <span className="px-3 py-1 font-mono tabular-nums text-xs font-medium text-ink bg-canvas border border-rule rounded-sm">
                  {booksPage} / {booksTotalPages}
                </span>
                <button
                  type="button"
                  disabled={booksPage >= booksTotalPages}
                  onClick={() => setBooksPage((p) => Math.min(booksTotalPages, p + 1))}
                  className="px-2.5 py-1 rounded-sm border border-rule bg-canvas text-dim hover:text-ink disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer text-xs"
                >
                  Sau
                </button>
                <button
                  type="button"
                  disabled={booksPage >= booksTotalPages}
                  onClick={() => setBooksPage(booksTotalPages)}
                  className="px-2 py-1 rounded-sm border border-rule bg-canvas text-dim hover:text-ink disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer text-xs"
                  title="Trang cuối"
                >
                  »
                </button>
              </div>
            </div>
          )}
        </section>
      )}

      {/* TAB 2: DANH SÁCH VĂN BẢN ĐÃ CẤP SỐ */}
      {activeTab === 'ASSIGNED' && (
        <DocumentBookAssignedTable
          books={books}
          assignedDocs={assignedDocs}
          assignedSearch={assignedSearch}
          setAssignedSearch={setAssignedSearch}
          filterBookId={filterBookId}
          setFilterBookId={setFilterBookId}
          assignedPage={assignedPage}
          setAssignedPage={setAssignedPage}
          assignedPageSize={assignedPageSize}
          setAssignedPageSize={setAssignedPageSize}
          onCopyNumber={(num) => {
            navigator.clipboard.writeText(num)
            toast.success(`Đã sao chép số hiệu: ${num}`)
          }}
        />
      )}

      {/* Modal cấu hình sổ văn bản */}
      <DocumentBookModal
        isOpen={configOpen}
        editingBook={editingBook}
        bookForm={bookForm}
        setBookForm={setBookForm}
        documentTypes={documentTypes}
        orgNodes={orgNodes}
        onUpdateNumberPattern={updateNumberPattern}
        onSave={() => void saveBook()}
        onClose={() => setConfigOpen(false)}
      />

      {/* Chi tiết sổ */}
      <DocumentBookDetailDrawer selected={selected} onClose={() => setSelected(null)} />

      {/* Hộp thoại xác nhận xóa sổ */}
      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Xác nhận xóa sổ văn bản"
        content={deleteTarget ? `Bạn có chắc chắn muốn xóa sổ "${deleteTarget.bookName ?? deleteTarget.name}" không?` : ''}
        confirmText="Xóa sổ"
        cancelText="Hủy"
        variant="danger"
        loading={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  )
}
