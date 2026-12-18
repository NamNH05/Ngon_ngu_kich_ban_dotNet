// Trang quản lý danh mục loại văn bản, độ khẩn, độ mật và từ điển hệ thống
import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { dictionaryApi } from '../../api/dictionary.api'
import type { DictionaryItem } from '../../api/types'
import ConfirmModal from '../../components/common/ConfirmModal'
import StatusBadge, { type StatusBadgeVariant } from '../../components/common/StatusBadge'
import { toast } from '../../components/common/toast'
import { ROUTES } from '../../constants/routes'
import { DictionaryItemsTab } from './DictionaryItemsPage'
import { usePermissions } from '../../hooks/usePermissions'

interface DocType {
  id?: number | string
  code: string
  name: string
  abbrev?: string
  count: number
  status: string
}

const DEFAULT_DOC_TYPES: DocType[] = [
  { code: 'QĐ', name: 'Quyết định', abbrev: 'QĐ', count: 89, status: 'Đang dùng' },
  { code: 'TB', name: 'Thông báo', abbrev: 'TB', count: 124, status: 'Đang dùng' },
  { code: 'CV', name: 'Công văn', abbrev: 'CV', count: 67, status: 'Đang dùng' },
  { code: 'KH', name: 'Kế hoạch', abbrev: 'KH', count: 23, status: 'Đang dùng' },
  { code: 'TT', name: 'Tờ trình', abbrev: 'TT', count: 18, status: 'Đang dùng' },
  { code: 'BB', name: 'Biên bản', abbrev: 'BB', count: 12, status: 'Đang dùng' },
  { code: 'HD', name: 'Hướng dẫn', abbrev: 'HD', count: 9, status: 'Đang dùng' },
  { code: 'BC', name: 'Báo cáo', abbrev: 'BC', count: 34, status: 'Đang dùng' },
  { code: 'GCN', name: 'Giấy chứng nhận', abbrev: 'GCN', count: 5, status: 'Ngừng dùng' },
]

interface DocTypeModalProps {
  docType?: DocType | null
  onClose: () => void
  onSave?: (item: DocType) => void
}

// Hộp thoại thêm hoặc chỉnh sửa loại văn bản
function DocTypeModal({ docType, onClose, onSave }: DocTypeModalProps) {
  const isEdit = Boolean(docType)
  const [form, setForm] = useState(
    docType
      ? { code: docType.code, name: docType.name, status: docType.status || 'Đang dùng' }
      : { code: '', name: '', status: 'Đang dùng' }
  )
  const [error, setError] = useState('')

  // Kiểm tra dữ liệu đầu vào trước khi lưu loại văn bản
  const handleSave = () => {
    if (!form.code.trim() || !form.name.trim()) {
      setError('Mã ký hiệu và Tên loại văn bản không được để trống.')
      return
    }
    onSave?.({
      ...form,
      code: form.code.trim().toUpperCase(),
      count: docType ? docType.count : 0,
    })
    onClose()
  }

  return (
    <div className="fixed inset-0 bg-ink/40 flex items-center justify-center z-50 p-4">
      <div className="bg-canvas border border-rule rounded-sm w-full max-w-md overflow-hidden flex flex-col">
        <div className="flex items-center justify-between px-6 py-4 border-b border-rule shrink-0">
          <h2 className="font-display font-semibold text-ink">{isEdit ? 'Chỉnh sửa loại văn bản' : 'Thêm loại văn bản mới'}</h2>
          <button type="button" onClick={onClose} aria-label="Đóng hộp thoại" className="text-faint hover:text-ink cursor-pointer">
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div className="p-6 space-y-4">
          <div>
            <label className="block text-dim text-xs font-medium mb-1.5">
              Mã loại văn bản (itemCd) <span className="text-bad">*</span>
            </label>
            <input
              value={form.code}
              onChange={e => setForm(p => ({ ...p, code: e.target.value }))}
              disabled={isEdit}
              placeholder="QĐ, TB, CV..."
              className="w-full bg-surface border border-rule rounded-sm px-3 py-2 text-xs text-ink focus:border-brand uppercase font-mono disabled:opacity-50"
            />
          </div>
          <div>
            <label className="block text-dim text-xs font-medium mb-1.5">
              Tên loại văn bản (nameVn) <span className="text-bad">*</span>
            </label>
            <input
              value={form.name}
              onChange={e => setForm(p => ({ ...p, name: e.target.value }))}
              placeholder="Ví dụ: Quyết định, Thông báo..."
              className="w-full bg-surface border border-rule rounded-sm px-3 py-2 text-xs text-ink focus:border-brand"
            />
          </div>
          <div>
            <label className="block text-dim text-xs font-medium mb-1.5">Trạng thái</label>
            <select
              value={form.status}
              onChange={e => setForm(p => ({ ...p, status: e.target.value }))}
              className="w-full bg-surface border border-rule rounded-sm px-3 py-2 text-xs text-ink focus:border-brand"
            >
              <option value="Đang dùng">Đang dùng</option>
              <option value="Ngừng dùng">Ngừng dùng</option>
            </select>
          </div>
          <div className="p-2.5 rounded-sm bg-surface border border-rule text-dim text-xs leading-relaxed">
            <em>Lưu ý:</em> Mẫu số hiệu văn bản (<code className="text-brand font-mono">{'{NUM}'}/MÃ-ĐƠNVỊ</code>) được định nghĩa và quản lý tập trung tại phân hệ <strong>Sổ văn bản</strong>.
          </div>
          {error && <p className="text-bad text-xs">{error}</p>}
        </div>

        <div className="flex gap-2 px-6 py-4 border-t border-rule shrink-0">
          <button type="button" onClick={handleSave} className="flex-1 bg-brand hover:bg-brand-dim text-white text-xs font-medium py-2 rounded-sm transition-colors cursor-pointer">
            {isEdit ? 'Lưu thay đổi' : 'Thêm loại văn bản'}
          </button>
          <button type="button" onClick={onClose} className="px-4 py-2 bg-surface border border-rule text-dim text-xs rounded-sm hover:text-ink cursor-pointer">
            Hủy
          </button>
        </div>
      </div>
    </div>
  )
}

// Tab quản lý danh sách loại văn bản
function LoaiVanBanTab({ documentTypes, onRefresh }: { documentTypes?: DocType[]; onRefresh?: () => void }) {
  const permissions = usePermissions()
  const [items, setItems] = useState<DocType[]>(documentTypes || DEFAULT_DOC_TYPES)
  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState<DocType | null>(null)
  const [search, setSearch] = useState('')
  const [deleteTarget, setDeleteTarget] = useState<DocType | null>(null)
  const [deleting, setDeleting] = useState(false)

  useEffect(() => {
    if (documentTypes) setItems(documentTypes)
  }, [documentTypes])

  // Lưu thông tin thêm mới hoặc cập nhật loại văn bản
  const handleSave = async (item: DocType) => {
    try {
      if (editing) {
        if (editing.id) {
          await dictionaryApi.update(editing.id, {
            nameVn: item.name,
            nameEn: item.name,
            displayOrder: item.count || 1,
            activeFlg: item.status === 'Đang dùng',
          })
        }
        setItems(prev => prev.map(t => (t.code === editing.code ? { ...t, ...item } : t)))
        toast.success(`Đã cập nhật loại văn bản "${item.name}".`)
      } else {
        const created = await dictionaryApi.create({
          groupCd: 'DOCUMENT_TYPE_CD',
          itemCd: item.code,
          nameVn: item.name,
          nameEn: item.name,
          displayOrder: items.length + 1,
          activeFlg: item.status === 'Đang dùng',
        }).catch(() => null)
        const newItem: DocType = {
          ...item,
          id: created?.id,
        }
        setItems(prev => [...prev, newItem])
        toast.success(`Đã thêm loại văn bản "${item.name}".`)
      }
      onRefresh?.()
    } catch {
      if (editing) {
        setItems(prev => prev.map(t => (t.code === editing.code ? { ...t, ...item } : t)))
      } else {
        setItems(prev => [...prev, item])
      }
      toast.error('Không thể đồng bộ thay đổi lên máy chủ.')
    }
  }

  // Thực thi xóa loại văn bản sau khi người dùng xác nhận
  const handleConfirmDelete = async () => {
    if (!deleteTarget) return
    setDeleting(true)
    try {
      if (deleteTarget.id) {
        await dictionaryApi.delete(deleteTarget.id)
      }
      setItems(prev => prev.filter(t => t.code !== deleteTarget.code))
      toast.success(`Đã xóa loại văn bản "${deleteTarget.name}".`)
      setDeleteTarget(null)
      onRefresh?.()
    } catch {
      toast.error(`Không thể xóa loại văn bản "${deleteTarget.name}".`)
    } finally {
      setDeleting(false)
    }
  }

  const [page, setPage] = useState(1)
  const pageSize = 8

  const filtered = items.filter(t => t.name.toLowerCase().includes(search.toLowerCase()) || t.code.toLowerCase().includes(search.toLowerCase()))
  const totalPages = Math.ceil(filtered.length / pageSize) || 1
  const pagedItems = filtered.slice((page - 1) * pageSize, page * pageSize)

  return (
    <div>
      <div className="flex items-center justify-between mb-4 flex-wrap gap-3">
        <div className="relative">
          <svg className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-faint" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
          <input
            value={search}
            onChange={e => { setSearch(e.target.value); setPage(1) }}
            placeholder="Tìm loại văn bản..."
            className="bg-surface border border-rule rounded-sm pl-9 pr-3 py-2 text-xs text-ink placeholder:text-faint focus:border-brand w-60"
          />
        </div>
        {permissions.canManageSystem && (
          <button type="button" onClick={() => { setEditing(null); setModalOpen(true) }} className="bg-brand hover:bg-brand-dim text-white text-xs px-3.5 py-2 rounded-sm font-medium cursor-pointer transition-colors">
            + Thêm loại văn bản
          </button>
        )}
      </div>

      <div className="bg-canvas rounded-sm border border-rule overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left min-w-[600px]">
            <thead>
              <tr className="border-b border-rule bg-surface text-faint font-medium">
                <th className="px-4 py-3">Mã</th>
                <th className="px-3 py-3">Tên loại văn bản</th>
                <th className="px-3 py-3">Thứ tự</th>
                <th className="px-3 py-3">Trạng thái</th>
                <th className="px-3 py-3 text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {pagedItems.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-faint">Không tìm thấy loại văn bản nào phù hợp.</td>
                </tr>
              ) : (
                pagedItems.map(t => (
                  <tr key={t.code} className="border-b border-rule/60 hover:bg-surface/60 transition-colors">
                    <td className="px-4 py-3 font-mono text-brand font-bold text-xs">{t.code}</td>
                    <td className="px-3 py-3 text-ink font-medium">{t.name}</td>
                    <td className="px-3 py-3 font-mono tabular-nums text-dim">{t.count}</td>
                    <td className="px-3 py-3">
                      <StatusBadge variant={t.status === 'Đang dùng' ? 'ok' : 'neutral'}>
                        {t.status}
                      </StatusBadge>
                    </td>
                    <td className="px-3 py-3 text-right space-x-2">
                      {permissions.canManageSystem ? (
                        <>
                          <button type="button" onClick={() => { setEditing(t); setModalOpen(true) }} className="text-brand text-xs hover:underline cursor-pointer">Sửa</button>
                          <button type="button" onClick={() => setDeleteTarget(t)} className="text-bad text-xs hover:underline cursor-pointer">Xóa</button>
                        </>
                      ) : (
                        <span className="text-faint text-xs italic">Chỉ xem</span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="px-4 py-2.5 bg-surface border-t border-rule flex items-center justify-between text-dim text-xs">
          <span>
            Hiển thị {filtered.length === 0 ? 0 : (page - 1) * pageSize + 1} - {Math.min(page * pageSize, filtered.length)} trong tổng số {filtered.length} loại văn bản
          </span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage(p => Math.max(1, p - 1))}
              className="px-2.5 py-1 rounded-sm border border-rule bg-canvas text-ink disabled:opacity-40 disabled:cursor-not-allowed hover:bg-surface-dim transition-colors cursor-pointer text-xs font-medium"
            >
              Trước
            </button>
            <span className="font-mono tabular-nums px-1.5 text-xs text-dim">
              {page} / {totalPages}
            </span>
            <button
              type="button"
              disabled={page >= totalPages}
              onClick={() => setPage(p => Math.min(totalPages, p + 1))}
              className="px-2.5 py-1 rounded-sm border border-rule bg-canvas text-ink disabled:opacity-40 disabled:cursor-not-allowed hover:bg-surface-dim transition-colors cursor-pointer text-xs font-medium"
            >
              Sau
            </button>
          </div>
        </div>
      </div>

      {modalOpen && <DocTypeModal docType={editing} onClose={() => setModalOpen(false)} onSave={handleSave} />}

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Xác nhận xóa loại văn bản"
        content={deleteTarget ? `Bạn có chắc chắn muốn xóa loại văn bản "${deleteTarget.name}" (${deleteTarget.code}) không?` : ''}
        confirmText="Xác nhận xóa"
        cancelText="Hủy"
        variant="danger"
        loading={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  )
}

// Xác định biến thể badge theo mã mức độ khẩn hoặc bảo mật
function getLevelBadgeVariant(code: string): StatusBadgeVariant {
  const c = code.toUpperCase()
  if (c.includes('SECRET') || c.includes('TOP_URGENT') || c.includes('HOA_TOC')) return 'bad'
  if (c.includes('CONFIDENTIAL') || c.includes('URGENT') || c.includes('KHAN') || c.includes('MAT')) return 'warn'
  return 'neutral'
}

// Tab hiển thị danh mục độ khẩn và độ mật
function DoKhanMatTab({ securityItems = [], urgencyItems = [] }: { securityItems?: DictionaryItem[]; urgencyItems?: DictionaryItem[] }) {
  const defaultSecurity: { code: string; name: string; desc: string }[] = [
    { code: 'NORMAL', name: 'Bình thường', desc: 'Văn bản hành chính lưu hành công khai nội bộ theo quy định chung.' },
    { code: 'CONFIDENTIAL', name: 'Mật', desc: 'Chỉ cán bộ có thẩm quyền và người được chỉ định nhận mới được phép xem.' },
    { code: 'SECRET', name: 'Tuyệt mật', desc: 'Văn bản bảo mật cao nhất, mã hóa và niêm phong chặt chẽ, cấm phát tán bên ngoài.' },
  ]

  const defaultUrgency: { code: string; name: string; desc: string }[] = [
    { code: 'NORMAL', name: 'Bình thường', desc: 'Xử lý theo quy trình phê duyệt thông thường (SLA chuẩn 3 ngày làm việc).' },
    { code: 'URGENT', name: 'Khẩn', desc: 'Ưu tiên duyệt trong vòng 24 giờ kể từ thời điểm tiếp nhận hồ sơ.' },
    { code: 'TOP_URGENT', name: 'Thượng khẩn / Hỏa tốc', desc: 'Xử lý ngay lập tức trong vòng 2-4 giờ theo chỉ đạo khẩn cấp của Ban Giám hiệu.' },
  ]

  return (
    <div className="space-y-6">
      <section className="bg-canvas rounded-sm border border-rule overflow-hidden p-4 space-y-3">
        <div>
          <h2 className="text-ink font-semibold text-sm">Danh mục Mức độ khẩn (Urgency Level)</h2>
          <p className="text-dim text-xs">Quy định thời hạn và mức độ ưu tiên xử lý văn bản trong luồng Workflow phê duyệt.</p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {(urgencyItems.length > 0 ? urgencyItems : defaultUrgency).map((u, i) => {
            const code = (u as DictionaryItem).itemCd || (u as { code: string }).code || `URG_${i}`
            const name = (u as DictionaryItem).nameVn || (u as { name: string }).name || code
            const desc = (u as { desc?: string }).desc || `Mức độ khẩn: ${name}`
            return (
              <div key={code} className="p-3.5 bg-surface border border-rule rounded-sm space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs font-bold text-ink">{code}</span>
                  <StatusBadge variant={getLevelBadgeVariant(code)} showDot={false}>{name}</StatusBadge>
                </div>
                <p className="text-dim text-xs leading-5">{desc}</p>
              </div>
            )
          })}
        </div>
      </section>

      <section className="bg-canvas rounded-sm border border-rule overflow-hidden p-4 space-y-3">
        <div>
          <h2 className="text-ink font-semibold text-sm">Danh mục Mức độ bảo mật (Security Level)</h2>
          <p className="text-dim text-xs">Phân cấp quyền truy cập, bảo vệ nội dung và tệp đính kèm văn bản theo quy định an toàn thông tin.</p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {(securityItems.length > 0 ? securityItems : defaultSecurity).map((s, i) => {
            const code = (s as DictionaryItem).itemCd || (s as { code: string }).code || `SEC_${i}`
            const name = (s as DictionaryItem).nameVn || (s as { name: string }).name || code
            const desc = (s as { desc?: string }).desc || `Mức độ bảo mật: ${name}`
            return (
              <div key={code} className="p-3.5 bg-surface border border-rule rounded-sm space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs font-bold text-ink">{code}</span>
                  <StatusBadge variant={getLevelBadgeVariant(code)} showDot={false}>{name}</StatusBadge>
                </div>
                <p className="text-dim text-xs leading-5">{desc}</p>
              </div>
            )
          })}
        </div>
      </section>
    </div>
  )
}

// Trang chính quản lý danh mục
export default function DanhMucPage({ tab = 'loai-van-ban' }: { tab?: string }) {
  const permissions = usePermissions()
  const [searchParams, setSearchParams] = useSearchParams()
  const tabFromUrl = searchParams.get('tab') || tab
  const [activeTab, setActiveTab] = useState(tabFromUrl)
  const [docTypes, setDocTypes] = useState<DocType[]>([])
  const [securityItems, setSecurityItems] = useState<DictionaryItem[]>([])
  const [urgencyItems, setUrgencyItems] = useState<DictionaryItem[]>([])
  const [catalogLoading, setCatalogLoading] = useState(true)
  const [catalogError, setCatalogError] = useState('')

  useEffect(() => {
    const currentParam = searchParams.get('tab')
    if (currentParam && currentParam !== activeTab) {
      setActiveTab(currentParam)
    }
  }, [searchParams, activeTab])

  const handleTabChange = (nextTab: string) => {
    setActiveTab(nextTab)
    setSearchParams({ tab: nextTab })
  }

  // Nạp dữ liệu từ điển loại văn bản, độ mật, độ khẩn từ backend
  const loadCatalog = () => {
    setCatalogLoading(true)
    setCatalogError('')

    dictionaryApi
      .lookupByGroups(['DOCUMENT_TYPE_CD', 'DOCUMENT_TYPE', 'SECURITY_LEVEL', 'URGENCY_LEVEL'])
      .then((items) => {
        const list = Array.isArray(items) ? items : []
        const rawTypes = list.filter(i => i.groupCd === 'DOCUMENT_TYPE_CD' || i.groupCd === 'DOCUMENT_TYPE')
        const rawSec = list.filter(i => i.groupCd === 'SECURITY_LEVEL')
        const rawUrg = list.filter(i => i.groupCd === 'URGENCY_LEVEL')

        if (rawTypes.length > 0) {
          setDocTypes(
            rawTypes.map(item => ({
              id: item.id,
              code: item.itemCd,
              name: item.nameVn,
              prefix: `${item.itemCd}-ĐHĐL`,
              count: item.displayOrder || 0,
              status: item.activeFlg !== false ? 'Đang dùng' : 'Ngừng dùng',
            }))
          )
        } else {
          setDocTypes(DEFAULT_DOC_TYPES)
        }

        setSecurityItems(rawSec)
        setUrgencyItems(rawUrg)
      })
      .catch(() => {
        setCatalogError('Không thể tải từ điển danh mục từ máy chủ. Đang hiển thị danh mục mặc định.')
        setDocTypes(DEFAULT_DOC_TYPES)
      })
      .finally(() => setCatalogLoading(false))
  }

  useEffect(() => {
    loadCatalog()
  }, [])

  return (
    <div className="p-6 space-y-5">
      {/* Tiêu đề trang */}
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <h1 className="font-display font-bold text-ink text-xl">Quản lý danh mục</h1>
          <p className="text-dim text-xs mt-0.5">
            Trung tâm quản lý tập trung: Loại văn bản, mức độ khẩn/mật và toàn bộ danh mục từ điển hệ thống
          </p>
        </div>

        {/* Đường dẫn nhanh tới phân hệ Sổ văn bản */}
        {permissions.canManageDocumentBooks && (
          <Link
            to={ROUTES.documentBooks}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-sm bg-brand/5 hover:bg-brand/10 border border-brand/30 text-brand text-xs font-medium transition-colors"
          >
            <svg className="w-4 h-4 text-brand" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
            </svg>
            <span>Mở Sổ văn bản</span>
          </Link>
        )}
      </div>

      {catalogLoading && <p className="text-faint text-xs">Đang tải danh mục...</p>}
      {catalogError && <p className="text-warn text-xs">{catalogError}</p>}

      {/* Thanh chuyển tab */}
      <div className="flex border-b border-rule overflow-x-auto">
        {[
          { id: 'loai-van-ban', label: 'Loại văn bản', count: docTypes.length || DEFAULT_DOC_TYPES.length },
          { id: 'do-khan-mat', label: 'Độ khẩn & Độ mật', count: (securityItems.length || 3) + (urgencyItems.length || 3) },
          { id: 'he-thong', label: 'Danh mục hệ thống (Từ điển)', count: 'Toàn bộ' },
        ].map(t => (
          <button
            type="button"
            key={t.id}
            onClick={() => handleTabChange(t.id)}
            className={`flex items-center gap-2 px-4 py-2.5 text-xs font-medium border-b-2 transition-colors -mb-px cursor-pointer whitespace-nowrap ${
              activeTab === t.id ? 'border-brand text-brand' : 'border-transparent text-dim hover:text-ink'
            }`}
          >
            {t.label}
            <span className={`text-xs font-mono tabular-nums px-1.5 rounded-sm border ${activeTab === t.id ? 'bg-brand/10 border-brand/30 text-brand' : 'bg-surface border-rule text-dim'}`}>
              {t.count}
            </span>
          </button>
        ))}
      </div>

      {/* Nội dung từng tab */}
      {activeTab === 'loai-van-ban' && <LoaiVanBanTab documentTypes={docTypes} onRefresh={loadCatalog} />}
      {activeTab === 'do-khan-mat' && <DoKhanMatTab securityItems={securityItems} urgencyItems={urgencyItems} />}
      {activeTab === 'he-thong' && <DictionaryItemsTab embedded />}
    </div>
  )
}
