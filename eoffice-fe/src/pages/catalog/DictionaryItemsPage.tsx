// Trang quản lý từ điển danh mục dùng chung của hệ thống
import { useCallback, useEffect, useState, useMemo } from 'react'
import { Navigate } from 'react-router-dom'
import dictionaryApi from '../../api/dictionary.api'
import type { DictionaryItem } from '../../api/types'
import ConfirmModal from '../../components/common/ConfirmModal'
import StatusBadge from '../../components/common/StatusBadge'
import { toast } from '../../components/common/toast'
import { usePermissions } from '../../hooks/usePermissions'

const emptyForm = { groupCd: '', itemCd: '', nameVn: '', nameEn: '', displayOrder: 0, activeFlg: true }

// Tab quản lý toàn bộ mục từ điển hệ thống
export function DictionaryItemsTab({ embedded = false }: { embedded?: boolean }) {
  const permissions = usePermissions()
  const [items, setItems] = useState<DictionaryItem[]>([])
  const [form, setForm] = useState(emptyForm)
  const [editing, setEditing] = useState<DictionaryItem | null>(null)
  const [showForm, setShowForm] = useState(false)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const [selectedIds, setSelectedIds] = useState<number[]>([])
  const [groupFilter, setGroupFilter] = useState('')
  const [lookupGroups, setLookupGroups] = useState('DOCUMENT_TYPE_CD,USER_STATUS_CD,EMPLOYMENT_STATUS_CD,ORG_NODE_TYPE_CD')
  const [lookupItems, setLookupItems] = useState<DictionaryItem[]>([])
  const [detail, setDetail] = useState<DictionaryItem | null>(null)
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)
  const [confirmState, setConfirmState] = useState<{ mode: 'single'; item: DictionaryItem } | { mode: 'batch' } | null>(null)
  const [deleting, setDeleting] = useState(false)

  // Tải danh sách mục từ điển từ backend
  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const result = await dictionaryApi.list({ size: 100 })
      const pageResult = result as unknown as { content?: DictionaryItem[]; items?: DictionaryItem[] }
      const listData = Array.isArray(result) ? result : pageResult?.content ?? pageResult?.items ?? []
      setItems(listData)
    } catch {
      setError('Không thể tải danh mục từ máy chủ. Vui lòng thử lại.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  // Gửi yêu cầu tạo mới hoặc cập nhật mục từ điển
  const submit = async () => {
    if (!form.groupCd || !form.itemCd || !form.nameVn) {
      setError('Vui lòng nhập đầy đủ nhóm, mã và tên danh mục.')
      return
    }
    setSaving(true)
    setError('')
    try {
      if (editing) {
        await dictionaryApi.update(editing.id, {
          nameVn: form.nameVn.trim(),
          nameEn: form.nameEn.trim(),
          displayOrder: Number(form.displayOrder),
          activeFlg: form.activeFlg,
        })
        toast.success(`Đã cập nhật danh mục "${form.nameVn}".`)
      } else {
        await dictionaryApi.create({
          groupCd: form.groupCd.trim().toUpperCase(),
          itemCd: form.itemCd.trim().toUpperCase(),
          nameVn: form.nameVn.trim(),
          nameEn: form.nameEn.trim(),
          displayOrder: Number(form.displayOrder),
          activeFlg: form.activeFlg,
        })
        toast.success(`Đã thêm mới danh mục "${form.nameVn}".`)
      }
      setEditing(null)
      setForm(emptyForm)
      setShowForm(false)
      await load()
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message
      setError(msg ? `Lỗi: ${msg}` : 'Lưu danh mục thất bại.')
    } finally {
      setSaving(false)
    }
  }

  // Mở form chỉnh sửa cho mục được chọn
  const edit = (item: DictionaryItem) => {
    setEditing(item)
    setForm({
      groupCd: item.groupCd,
      itemCd: item.itemCd,
      nameVn: item.nameVn,
      nameEn: item.nameEn || '',
      displayOrder: item.displayOrder ?? 0,
      activeFlg: item.activeFlg !== false,
    })
    setError('')
    setShowForm(true)
  }

  // Đóng mở form thêm mới danh mục
  const toggleCreate = () => {
    if (showForm && !editing) {
      setShowForm(false)
    } else {
      setEditing(null)
      setForm(emptyForm)
      setError('')
      setShowForm(true)
    }
  }

  // Xử lý xác nhận xóa đơn lẻ hoặc xóa hàng loạt
  const handleConfirmDelete = async () => {
    if (!confirmState) return
    setDeleting(true)
    try {
      if (confirmState.mode === 'single') {
        await dictionaryApi.delete(confirmState.item.id)
        toast.success(`Đã xóa mục "${confirmState.item.nameVn}".`)
      } else {
        await dictionaryApi.batchDelete(selectedIds)
        toast.success(`Đã xóa thành công ${selectedIds.length} mục.`)
        setSelectedIds([])
      }
      setConfirmState(null)
      await load()
    } catch {
      toast.error(confirmState.mode === 'single' ? 'Xóa danh mục thất bại.' : 'Xóa các mục đã chọn thất bại.')
    } finally {
      setDeleting(false)
    }
  }

  // Tra cứu danh mục theo danh sách mã nhóm
  const lookupByGroups = async () => {
    try {
      const res = await dictionaryApi.lookupByGroups(
        lookupGroups.split(',').map(group => group.trim()).filter(Boolean)
      )
      setLookupItems(res || [])
      setError('')
    } catch {
      setError('Tra cứu danh mục theo nhóm thất bại.')
    }
  }

  // Tải thông tin chi tiết một mục danh mục
  const showDetail = async (item: DictionaryItem) => {
    try {
      setDetail(await dictionaryApi.getById(item.id))
      setError('')
    } catch {
      setError('Không thể tải chi tiết danh mục.')
    }
  }

  const visibleItems = useMemo(() => {
    if (!groupFilter.trim()) return items
    const q = groupFilter.toLowerCase().trim()
    return items.filter(item =>
      item.groupCd.toLowerCase().includes(q) ||
      item.nameVn.toLowerCase().includes(q) ||
      item.itemCd.toLowerCase().includes(q) ||
      Boolean(item.nameEn && item.nameEn.toLowerCase().includes(q))
    )
  }, [items, groupFilter])

  const totalPages = Math.ceil(visibleItems.length / pageSize) || 1
  const pagedItems = useMemo(() => {
    return visibleItems.slice((page - 1) * pageSize, page * pageSize)
  }, [visibleItems, page, pageSize])

  const uniqueGroups = useMemo(() => {
    return Array.from(new Set(items.map(i => i.groupCd).filter(Boolean)))
  }, [items])

  return (
    <div className={embedded ? 'space-y-4 pt-1' : 'p-6 space-y-4'}>
      {/* Tiêu đề trang */}
      {!embedded ? (
        <div className="flex items-center justify-between flex-wrap gap-3">
          <div>
            <h1 className="font-display font-bold text-ink text-lg">Danh mục hệ thống</h1>
            <p className="text-dim text-xs mt-0.5">Quản lý từ điển tham số dùng chung (loại văn bản, trạng thái, độ khẩn, độ mật)</p>
          </div>
          <button
            type="button"
            onClick={toggleCreate}
            className={`flex items-center gap-1.5 text-xs px-3.5 py-2 rounded-sm font-medium cursor-pointer transition-colors ${
              showForm && !editing
                ? 'bg-surface border border-rule text-dim hover:text-ink'
                : 'bg-brand hover:bg-brand-dim text-white'
            }`}
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              {showForm && !editing ? (
                <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
              ) : (
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
              )}
            </svg>
            <span>{showForm && !editing ? 'Ẩn form thêm danh mục' : '+ Thêm danh mục'}</span>
          </button>
        </div>
      ) : (
        <div className="flex items-center justify-between flex-wrap gap-3 pb-2 border-b border-rule">
          <p className="text-dim text-xs">
            Quản lý từ điển tham số mã dùng chung cho toàn bộ hệ thống (DOCUMENT_TYPE, URGENCY_LEVEL, SECURITY_LEVEL...)
          </p>
          <button
            type="button"
            onClick={toggleCreate}
            className={`flex items-center gap-1.5 text-xs px-3.5 py-1.5 rounded-sm font-medium cursor-pointer transition-colors ${
              showForm && !editing
                ? 'bg-surface border border-rule text-dim hover:text-ink'
                : 'bg-brand hover:bg-brand-dim text-white'
            }`}
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              {showForm && !editing ? (
                <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
              ) : (
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
              )}
            </svg>
            <span>{showForm && !editing ? 'Ẩn form thêm' : '+ Thêm mục từ điển'}</span>
          </button>
        </div>
      )}

      {/* Thông báo lỗi */}
      {error && (
        <div className="p-3 rounded-sm bg-bad/5 border border-bad/30 text-bad text-xs flex justify-between items-center">
          <span>{error}</span>
          <button type="button" onClick={() => setError('')} className="font-semibold ml-2 cursor-pointer text-bad text-xs">Đóng</button>
        </div>
      )}

      {/* Thanh tra cứu theo nhóm */}
      <section className="bg-canvas border border-rule rounded-sm p-4 space-y-3">
        <div className="flex flex-wrap gap-2">
          <input
            value={lookupGroups}
            onChange={event => setLookupGroups(event.target.value)}
            placeholder="Nhập các mã nhóm, phân cách bằng dấu phẩy (vd: DOCUMENT_TYPE, USER_STATUS_CD)"
            className="flex-1 min-w-64 bg-surface border border-rule rounded-sm px-3 py-2 text-xs text-ink placeholder:text-faint focus:border-brand"
          />
          <button
            type="button"
            onClick={() => void lookupByGroups()}
            className="bg-surface hover:bg-surface-dim border border-rule text-ink text-xs px-3.5 py-2 rounded-sm font-medium cursor-pointer transition-colors"
          >
            Tra cứu theo nhóm
          </button>
        </div>
        {lookupItems.length > 0 && (
          <div className="flex flex-wrap gap-1.5 pt-1">
            <span className="text-xs text-faint self-center mr-1">Kết quả:</span>
            {lookupItems.map(item => (
              <button
                type="button"
                key={item.id}
                onClick={() => void showDetail(item)}
                className="text-xs text-brand hover:underline bg-surface border border-rule rounded-sm px-2.5 py-1 cursor-pointer"
              >
                {item.groupCd}/{item.itemCd} · <span className="text-ink">{item.nameVn}</span>
              </button>
            ))}
          </div>
        )}
      </section>

      {/* Thẻ chi tiết khi chọn từ kết quả tra cứu */}
      {detail && (
        <section className="bg-canvas border border-brand/40 rounded-sm p-4">
          <div className="flex items-center justify-between gap-4">
            <div className="space-y-1">
              <span className="text-xs text-brand font-mono font-semibold tabular-nums">Chi tiết danh mục #{detail.id}</span>
              <h3 className="text-ink text-sm font-semibold">
                {detail.nameVn} {detail.nameEn ? `(${detail.nameEn})` : ''}
              </h3>
              <p className="text-dim text-xs font-mono">
                Nhóm: <span className="text-ink">{detail.groupCd}</span> · Mã mục: <span className="text-brand font-bold">{detail.itemCd}</span> · Thứ tự: {detail.displayOrder} · Trạng thái: {detail.activeFlg ? 'Đang kích hoạt' : 'Ngừng dùng'}
              </p>
            </div>
            <button type="button" onClick={() => setDetail(null)} className="text-dim hover:text-ink text-xs px-2 py-1 bg-surface border border-rule rounded-sm cursor-pointer">
              Đóng
            </button>
          </div>
        </section>
      )}

      {/* Form thêm mới hoặc chỉnh sửa danh mục */}
      {showForm && (
        <section className="bg-canvas border border-brand/40 rounded-sm p-5 space-y-4">
          <div className="flex items-center justify-between border-b border-rule pb-3">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-brand" />
              <h2 className="text-ink text-sm font-semibold">
                {editing ? `Chỉnh sửa danh mục "${editing.nameVn}" (#${editing.id})` : 'Thêm mục danh mục mới'}
              </h2>
            </div>
            <button
              type="button"
              onClick={() => { setShowForm(false); setEditing(null); setForm(emptyForm) }}
              className="text-dim hover:text-ink text-xs cursor-pointer p-1"
            >
              Đóng form
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            <div>
              <label className="block text-dim text-xs font-medium mb-1">
                Mã nhóm (groupCd) <span className="text-bad">*</span>
              </label>
              <input
                disabled={Boolean(editing)}
                value={form.groupCd}
                onChange={e => setForm(p => ({ ...p, groupCd: e.target.value.toUpperCase() }))}
                placeholder="VD: DOCUMENT_TYPE"
                className="w-full bg-surface border border-rule rounded-sm px-3 py-2 text-xs text-ink font-mono focus:border-brand disabled:opacity-50 uppercase"
              />
            </div>

            <div>
              <label className="block text-dim text-xs font-medium mb-1">
                Mã mục (itemCd) <span className="text-bad">*</span>
              </label>
              <input
                disabled={Boolean(editing)}
                value={form.itemCd}
                onChange={e => setForm(p => ({ ...p, itemCd: e.target.value.toUpperCase() }))}
                placeholder="VD: QD"
                className="w-full bg-surface border border-rule rounded-sm px-3 py-2 text-xs text-ink font-mono focus:border-brand disabled:opacity-50 uppercase"
              />
            </div>

            <div>
              <label className="block text-dim text-xs font-medium mb-1">
                Tên tiếng Việt <span className="text-bad">*</span>
              </label>
              <input
                value={form.nameVn}
                onChange={e => setForm(p => ({ ...p, nameVn: e.target.value }))}
                placeholder="VD: Quyết định"
                className="w-full bg-surface border border-rule rounded-sm px-3 py-2 text-xs text-ink focus:border-brand"
              />
            </div>

            <div>
              <label className="block text-dim text-xs font-medium mb-1">
                Tên tiếng Anh
              </label>
              <input
                value={form.nameEn}
                onChange={e => setForm(p => ({ ...p, nameEn: e.target.value }))}
                placeholder="VD: Decision"
                className="w-full bg-surface border border-rule rounded-sm px-3 py-2 text-xs text-ink focus:border-brand"
              />
            </div>

            <div>
              <label className="block text-dim text-xs font-medium mb-1">
                Thứ tự hiển thị
              </label>
              <input
                type="number"
                value={form.displayOrder}
                onChange={e => setForm(p => ({ ...p, displayOrder: Number(e.target.value) }))}
                className="w-full bg-surface border border-rule rounded-sm px-3 py-2 text-xs text-ink focus:border-brand font-mono tabular-nums"
              />
            </div>

            <div className="flex items-center pt-5">
              <label className="flex items-center gap-2 text-xs text-ink cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={form.activeFlg}
                  onChange={e => setForm(p => ({ ...p, activeFlg: e.target.checked }))}
                  className="rounded-sm border-rule"
                />
                <span className="font-medium">Đang kích hoạt sử dụng</span>
              </label>
            </div>
          </div>

          <div className="flex gap-2 pt-2 border-t border-rule">
            <button
              type="button"
              disabled={saving}
              onClick={() => void submit()}
              className="bg-brand hover:bg-brand-dim text-white text-xs px-5 py-2 rounded-sm font-medium cursor-pointer transition-colors disabled:opacity-50"
            >
              {saving ? 'Đang lưu...' : (editing ? 'Cập nhật danh mục' : 'Thêm mới danh mục')}
            </button>
            <button
              type="button"
              onClick={() => { setShowForm(false); setEditing(null); setForm(emptyForm); setError('') }}
              className="px-4 py-2 bg-surface border border-rule text-dim hover:text-ink text-xs rounded-sm cursor-pointer transition-colors"
            >
              Hủy
            </button>
          </div>
        </section>
      )}

      {/* Bảng dữ liệu chính */}
      <section className="bg-canvas border border-rule rounded-sm overflow-hidden">
        <div className="px-4 py-3 border-b border-rule flex flex-wrap items-center justify-between gap-3 bg-surface">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-xs text-ink font-semibold tabular-nums">
              {loading ? 'Đang tải...' : `${visibleItems.length} danh mục`}
            </span>
            <input
              value={groupFilter}
              onChange={event => {
                setGroupFilter(event.target.value)
                setPage(1)
              }}
              placeholder="Lọc theo nhóm, mã hoặc tên..."
              className="bg-canvas border border-rule rounded-sm px-3 py-1.5 text-xs text-ink placeholder:text-faint focus:border-brand w-64"
            />
            {uniqueGroups.length > 0 && (
              <select
                value={groupFilter}
                onChange={e => {
                  setGroupFilter(e.target.value)
                  setPage(1)
                }}
                className="bg-canvas border border-rule rounded-sm px-2.5 py-1.5 text-xs text-ink focus:border-brand"
              >
                <option value="">Tất cả các nhóm ({uniqueGroups.length})</option>
                {uniqueGroups.map(g => (
                  <option key={g} value={g}>{g}</option>
                ))}
              </select>
            )}
          </div>

          {permissions.canManageSystem && (
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={!selectedIds.length}
                onClick={() => setConfirmState({ mode: 'batch' })}
                className="bg-bad hover:bg-bad/90 text-white text-xs px-3 py-1.5 rounded-sm disabled:opacity-30 cursor-pointer transition-colors"
              >
                Xóa {selectedIds.length ? `(${selectedIds.length}) mục đã chọn` : 'mục đã chọn'}
              </button>
            </div>
          )}
        </div>

        {!loading && visibleItems.length === 0 ? (
          <div className="p-12 text-center text-faint text-xs">
            {groupFilter ? 'Không tìm thấy mục danh mục nào khớp với bộ lọc.' : 'Chưa có dữ liệu danh mục nào trong hệ thống.'}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs min-w-[720px]">
              <thead className="bg-surface border-b border-rule text-dim font-medium">
                <tr>
                  <th className="w-10 px-4 py-3">
                    <input
                      type="checkbox"
                      checked={pagedItems.length > 0 && pagedItems.every(item => selectedIds.includes(item.id))}
                      onChange={event => {
                        const pageIds = pagedItems.map(item => item.id)
                        if (event.target.checked) {
                          setSelectedIds(prev => Array.from(new Set([...prev, ...pageIds])))
                        } else {
                          setSelectedIds(prev => prev.filter(id => !pageIds.includes(id)))
                        }
                      }}
                      className="rounded-sm border-rule"
                    />
                  </th>
                  <th className="px-4 py-3">Mã nhóm</th>
                  <th className="px-4 py-3">Mã mục</th>
                  <th className="px-4 py-3">Tên hiển thị (VN / EN)</th>
                  <th className="px-4 py-3 text-center">Thứ tự</th>
                  <th className="px-4 py-3">Trạng thái</th>
                  <th className="px-4 py-3 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-rule/60">
                {pagedItems.map(item => (
                  <tr key={item.id} className="hover:bg-surface/60 transition-colors">
                    <td className="px-4 py-3">
                      <input
                        type="checkbox"
                        checked={selectedIds.includes(item.id)}
                        onChange={() =>
                          setSelectedIds(current =>
                            current.includes(item.id)
                              ? current.filter(id => id !== item.id)
                              : [...current, item.id]
                          )
                        }
                        className="rounded-sm border-rule"
                      />
                    </td>
                    <td className="px-4 py-3 font-mono font-semibold text-xs text-brand">
                      {item.groupCd}
                    </td>
                    <td className="px-4 py-3">
                      <span className="font-mono font-bold text-xs text-ink bg-surface border border-rule px-2 py-0.5 rounded-sm inline-block">
                        {item.itemCd}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-ink font-medium">
                      <div>{item.nameVn}</div>
                      {item.nameEn && <div className="text-xs text-dim italic">{item.nameEn}</div>}
                    </td>
                    <td className="px-4 py-3 text-center font-mono tabular-nums text-dim text-xs">
                      {item.displayOrder}
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge variant={item.activeFlg ? 'ok' : 'neutral'}>
                        {item.activeFlg ? 'Đang dùng' : 'Tắt'}
                      </StatusBadge>
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      {permissions.canManageSystem ? (
                        <>
                          <button
                            type="button"
                            onClick={() => edit(item)}
                            className="text-brand hover:underline font-medium text-xs mr-3 cursor-pointer"
                          >
                            Sửa
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmState({ mode: 'single', item })}
                            className="text-bad hover:underline font-medium text-xs cursor-pointer"
                          >
                            Xóa
                          </button>
                        </>
                      ) : (
                        <span className="text-faint text-xs italic">Chỉ xem</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Chân trang phân trang */}
        {visibleItems.length > 0 && (
          <div className="px-4 py-3 border-t border-rule flex flex-wrap items-center justify-between gap-3 bg-surface text-xs">
            <div className="flex items-center gap-3 text-dim">
              <span className="tabular-nums">
                Hiển thị <strong className="text-ink font-semibold">{Math.min((page - 1) * pageSize + 1, visibleItems.length)}</strong> -{' '}
                <strong className="text-ink font-semibold">{Math.min(page * pageSize, visibleItems.length)}</strong> trong tổng số{' '}
                <strong className="text-ink font-semibold">{visibleItems.length}</strong> danh mục
              </span>
              <div className="flex items-center gap-1.5 border-l border-rule pl-3">
                <span className="text-xs text-dim">Hiển thị:</span>
                <select
                  value={pageSize}
                  onChange={e => {
                    setPageSize(Number(e.target.value))
                    setPage(1)
                  }}
                  className="bg-canvas border border-rule rounded-sm px-2 py-0.5 text-xs text-ink focus:border-brand cursor-pointer"
                >
                  <option value={10}>10 / trang</option>
                  <option value={20}>20 / trang</option>
                  <option value={50}>50 / trang</option>
                  <option value={100}>100 / trang</option>
                </select>
              </div>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage(1)}
                className="px-2 py-1 rounded-sm border border-rule bg-canvas text-ink hover:bg-surface-dim disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer text-xs"
                title="Trang đầu"
              >
                «
              </button>
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage(prev => Math.max(prev - 1, 1))}
                className="px-2.5 py-1 rounded-sm border border-rule bg-canvas text-ink hover:bg-surface-dim disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer text-xs font-medium"
              >
                ‹ Trước
              </button>
              <span className="px-3 py-1 rounded-sm bg-brand/5 text-brand font-semibold tabular-nums text-xs border border-brand/30">
                {page} / {totalPages}
              </span>
              <button
                type="button"
                disabled={page >= totalPages}
                onClick={() => setPage(prev => Math.min(prev + 1, totalPages))}
                className="px-2.5 py-1 rounded-sm border border-rule bg-canvas text-ink hover:bg-surface-dim disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer text-xs font-medium"
              >
                Sau ›
              </button>
              <button
                type="button"
                disabled={page >= totalPages}
                onClick={() => setPage(totalPages)}
                className="px-2 py-1 rounded-sm border border-rule bg-canvas text-ink hover:bg-surface-dim disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer text-xs"
                title="Trang cuối"
              >
                »
              </button>
            </div>
          </div>
        )}
      </section>

      <ConfirmModal
        open={Boolean(confirmState)}
        title={confirmState?.mode === 'batch' ? 'Xác nhận xóa hàng loạt' : 'Xác nhận xóa danh mục'}
        content={
          confirmState?.mode === 'batch'
            ? `Bạn có chắc muốn xóa ${selectedIds.length} mục đã chọn?`
            : confirmState?.mode === 'single'
              ? `Bạn có chắc chắn muốn xóa danh mục "${confirmState.item.nameVn}" (${confirmState.item.itemCd})?`
              : ''
        }
        confirmText="Xác nhận xóa"
        cancelText="Hủy"
        variant="danger"
        loading={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setConfirmState(null)}
      />
    </div>
  )
}

export default function DictionaryItemsPage() {
  return <Navigate to="/danh-muc?tab=he-thong" replace />
}