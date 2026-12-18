// Hộp thoại thêm mới hoặc chỉnh sửa thông tin đơn vị tổ chức
import { useMemo, useState } from 'react'
import type { OrgNode } from '../../api/types'
import type { OrgTreeNodeData } from './orgTreeConstants'

export interface UnitModalProps {
  unit?: OrgNode | OrgTreeNodeData | null
  parentId?: number | null
  allUnits: OrgNode[]
  onClose: () => void
  onSave: (form: { code: string; nameVn: string; nameEn?: string; typeCd: string; parentId: number | null; orgOrder: number }) => Promise<void>
}

// Form tạo/sửa đơn vị kèm kiểm tra tránh chọn vòng lặp đơn vị cha
export default function UnitModal({ unit, parentId, allUnits, onClose, onSave }: UnitModalProps) {
  const isEdit = Boolean(unit)
  const initialParentId = unit
    ? ((unit as OrgNode).parentId ?? (unit as OrgTreeNodeData).parentId ?? null)
    : (parentId ?? null)

  const normalizeToBackendTypeCd = (t?: string): string => {
    if (!t) return 'DEPARTMENT'
    const u = t.toUpperCase()
    if (['UNIVERSITY', 'TRUONG', 'DHDL', 'BGH'].includes(u)) return 'UNIVERSITY'
    if (['FACULTY', 'KHOA'].includes(u)) return 'FACULTY'
    if (['DEPARTMENT', 'PHONG'].includes(u)) return 'DEPARTMENT'
    if (['CENTER', 'TRUNG-TAM', 'TRUNGTAM'].includes(u)) return 'CENTER'
    if (['MAJOR', 'NGANH', 'TO', 'TEAM'].includes(u)) return 'MAJOR'
    return u
  }

  const [formCode, setFormCode] = useState(unit?.code || '')
  const [formNameVn, setFormNameVn] = useState((unit as OrgNode)?.nameVn || (unit as OrgTreeNodeData)?.name || '')
  const [formNameEn, setFormNameEn] = useState((unit as OrgNode)?.nameEn || (unit as unknown as { nameEn?: string })?.nameEn || '')
  const [formTypeCd, setFormTypeCd] = useState(normalizeToBackendTypeCd((unit as OrgNode)?.typeCd || (unit as OrgTreeNodeData)?.type))
  const [formParentId, setFormParentId] = useState<number | null>(initialParentId)
  const [formOrgOrder, setFormOrgOrder] = useState<number>((unit as OrgNode)?.orgOrder ?? (unit as unknown as { orgOrder?: number })?.orgOrder ?? 0)
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  // Loại trừ chính đơn vị đang sửa và các đơn vị con của nó khỏi danh sách đơn vị cha
  const parentCandidates = useMemo(() => {
    if (!unit) return allUnits
    const forbidden = new Set<number | string>([unit.id])
    let changed = true
    while (changed) {
      changed = false
      allUnits.forEach(u => {
        if (u.parentId && forbidden.has(u.parentId) && !forbidden.has(u.id)) {
          forbidden.add(u.id)
          changed = true
        }
      })
    }
    return allUnits.filter(u => !forbidden.has(u.id))
  }, [allUnits, unit])

  // Xác thực và gửi dữ liệu lưu đơn vị
  const handleSubmit = async () => {
    if (!formCode.trim()) {
      setError('Mã đơn vị không được để trống.')
      return
    }
    if (!formNameVn.trim()) {
      setError('Tên tiếng Việt không được để trống.')
      return
    }
    setError('')
    setSaving(true)
    try {
      await onSave({
        code: formCode.trim().toUpperCase(),
        nameVn: formNameVn.trim(),
        nameEn: formNameEn.trim() || undefined,
        typeCd: formTypeCd,
        parentId: formParentId,
        orgOrder: formOrgOrder,
      })
      onClose()
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message
      setError(msg || 'Lỗi khi lưu đơn vị.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="fixed inset-0 bg-ink/40 flex items-center justify-center z-50 p-4">
      <div className="bg-canvas border border-rule rounded-sm w-full max-w-lg p-6 space-y-4">
        <div className="flex items-center justify-between border-b border-rule pb-3">
          <h3 className="font-display font-semibold text-ink text-base">
            {isEdit ? `Chỉnh sửa đơn vị: ${(unit as OrgNode)?.nameVn || (unit as OrgTreeNodeData)?.name}` : 'Thêm mới đơn vị'}
          </h3>
          <button type="button" onClick={onClose} aria-label="Đóng hộp thoại" className="text-dim hover:text-ink cursor-pointer">
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {error && <div className="p-2.5 rounded-sm bg-bad/5 border border-bad/30 text-bad text-xs">{error}</div>}

        <div className="space-y-3 text-xs">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-dim mb-1 font-medium">Mã đơn vị <span className="text-bad">*</span></label>
              <input
                value={formCode}
                disabled={isEdit}
                onChange={e => setFormCode(e.target.value)}
                placeholder="Ví dụ: HCTH, CNTT, PDT..."
                className="w-full bg-surface border border-rule rounded-sm px-3 py-2 text-ink focus:border-brand font-mono disabled:bg-surface-dim disabled:text-dim"
              />
            </div>
            <div>
              <label className="block text-dim mb-1 font-medium">Loại đơn vị <span className="text-bad">*</span></label>
              <select
                value={formTypeCd}
                disabled={isEdit}
                onChange={e => setFormTypeCd(e.target.value)}
                className="w-full bg-surface border border-rule rounded-sm px-3 py-2 text-ink focus:border-brand disabled:bg-surface-dim disabled:text-dim"
              >
                <option value="UNIVERSITY">Trường (UNIVERSITY)</option>
                <option value="DEPARTMENT">Phòng / Ban chức năng (DEPARTMENT)</option>
                <option value="FACULTY">Khoa đào tạo (FACULTY)</option>
                <option value="CENTER">Trung tâm (CENTER)</option>
                <option value="MAJOR">Ngành / Bộ môn (MAJOR)</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-dim mb-1 font-medium">Tên đơn vị (Tiếng Việt) <span className="text-bad">*</span></label>
            <input
              value={formNameVn}
              onChange={e => setFormNameVn(e.target.value)}
              placeholder="Ví dụ: Phòng Hành chính Tổng hợp"
              className="w-full bg-surface border border-rule rounded-sm px-3 py-2 text-ink focus:border-brand"
            />
          </div>

          <div>
            <label className="block text-dim mb-1 font-medium">Tên đơn vị (Tiếng Anh)</label>
            <input
              value={formNameEn}
              onChange={e => setFormNameEn(e.target.value)}
              placeholder="Ví dụ: General Administration Department"
              className="w-full bg-surface border border-rule rounded-sm px-3 py-2 text-ink focus:border-brand"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-dim mb-1 font-medium">Đơn vị cấp trên (Parent)</label>
              <select
                value={formParentId === null ? '' : formParentId}
                onChange={e => setFormParentId(e.target.value ? Number(e.target.value) : null)}
                className="w-full bg-surface border border-rule rounded-sm px-3 py-2 text-ink focus:border-brand"
              >
                <option value="">— Là đơn vị cấp cao nhất (Gốc) —</option>
                {parentCandidates.map(p => (
                  <option key={p.id} value={p.id}>
                    [{p.code}] {p.nameVn}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-dim mb-1 font-medium">Thứ tự hiển thị (orgOrder)</label>
              <input
                type="number"
                value={formOrgOrder}
                onChange={e => setFormOrgOrder(Number(e.target.value))}
                className="w-full bg-surface border border-rule rounded-sm px-3 py-2 text-ink font-mono tabular-nums focus:border-brand"
              />
            </div>
          </div>
        </div>

        <div className="flex gap-2 pt-2 border-t border-rule">
          <button
            type="button"
            disabled={saving}
            onClick={handleSubmit}
            className="flex-1 bg-brand hover:bg-brand-dim text-white text-xs font-medium py-2 rounded-sm cursor-pointer disabled:opacity-50 transition-colors"
          >
            {saving ? 'Đang lưu...' : isEdit ? 'Lưu thay đổi' : 'Tạo đơn vị'}
          </button>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 bg-surface border border-rule text-dim hover:text-ink text-xs rounded-sm cursor-pointer"
          >
            Hủy
          </button>
        </div>
      </div>
    </div>
  )
}

