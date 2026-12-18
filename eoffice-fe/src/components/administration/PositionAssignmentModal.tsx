// Hộp thoại tạo mới quyết định bổ nhiệm chức vụ cho cán bộ
import { useEffect, useState, type FormEvent } from 'react'
import positionAssignmentsApi from '../../api/positionAssignments.api'
import type { CreatePositionAssignmentRequest } from '../../api/types'
import { POSITION_OPTIONS, normalizePositionCode } from '../../constants/positions'
import { getErrorMessage } from '../../constants/errorCodes'
import type { FlatOrgNodeOption } from '../../utils/orgNodes'

interface PositionAssignmentModalProps {
  isOpen: boolean
  onClose: () => void
  onSuccess: (msg?: string) => void
  userLoginId: number
  username?: string
  userFullName?: string
  orgNodes: FlatOrgNodeOption[]
}

// Form khởi tạo quyết định bổ nhiệm chức vụ và đơn vị công tác
export default function PositionAssignmentModal({
  isOpen,
  onClose,
  onSuccess,
  userLoginId,
  username,
  userFullName,
  orgNodes,
}: PositionAssignmentModalProps) {
  const defaultFrom = new Date().toISOString().slice(0, 10)
  const computeEndDate = (startDateStr: string, years = 5) => {
    try {
      const d = new Date(startDateStr)
      if (isNaN(d.getTime())) return ''
      d.setFullYear(d.getFullYear() + years)
      d.setDate(d.getDate() - 1)
      return d.toISOString().slice(0, 10)
    } catch {
      return ''
    }
  }

  const [createForm, setCreateForm] = useState({
    orgNodeId: '',
    positionCd: '',
    isPrimary: false,
    effectiveFrom: defaultFrom,
    effectiveTo: computeEndDate(defaultFrom, 5),
    decisionNumber: '',
  })
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (isOpen) {
      const from = new Date().toISOString().slice(0, 10)
      setCreateForm({
        orgNodeId: '',
        positionCd: '',
        isPrimary: false,
        effectiveFrom: from,
        effectiveTo: computeEndDate(from, 5),
        decisionNumber: '',
      })
      setError('')
    }
  }, [isOpen])

  if (!isOpen) return null

  // Kiểm tra dữ liệu và gửi yêu cầu tạo quyết định bổ nhiệm
  const handleCreate = async (e: FormEvent) => {
    e.preventDefault()
    if (!createForm.orgNodeId) {
      setError('Vui lòng chọn đơn vị / phòng ban công tác.')
      return
    }

    const normPositionCd = normalizePositionCode(createForm.positionCd)
    if (!normPositionCd) {
      setError('Vui lòng chọn chức vụ bổ nhiệm.')
      return
    }

    setSubmitting(true)
    setError('')
    try {
      const payload: CreatePositionAssignmentRequest = {
        userLoginId,
        orgNodeId: Number(createForm.orgNodeId),
        positionCd: normPositionCd,
        isPrimary: createForm.isPrimary,
        effectiveFrom: createForm.effectiveFrom,
        effectiveTo: createForm.effectiveTo,
        decisionNumber: createForm.decisionNumber.trim() || undefined,
      }
      await positionAssignmentsApi.create(payload)
      onSuccess('Tạo quyết định bổ nhiệm chức vụ thành công!')
      onClose()
    } catch (err: unknown) {
      const resp = (err as { response?: { data?: { code?: string; message?: string } } })?.response?.data
      const msg = getErrorMessage(resp?.code || resp?.message || '')
      setError(msg || 'Không thể tạo quyết định bổ nhiệm. Vui lòng kiểm tra lại.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 bg-ink/40 flex items-center justify-center p-4">
      <div className="bg-canvas border border-rule rounded-sm max-w-lg w-full p-5 space-y-4">
        <div className="flex items-center justify-between border-b border-rule pb-3">
          <h3 className="font-semibold text-ink text-base">Tạo quyết định bổ nhiệm chức vụ</h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng hộp thoại"
            className="text-dim hover:text-ink cursor-pointer text-lg leading-none"
          >
            &times;
          </button>
        </div>

        {error && (
          <div className="p-3 rounded-sm bg-bad/5 border border-bad/30 text-bad text-xs flex items-center justify-between">
            <span>{error}</span>
            <button
              type="button"
              onClick={() => setError('')}
              className="text-bad ml-2 font-bold cursor-pointer text-sm leading-none"
            >
              &times;
            </button>
          </div>
        )}

        <form onSubmit={handleCreate} className="space-y-3.5 text-sm">
          <div>
            <label className="block text-dim mb-1">Cán bộ được bổ nhiệm</label>
            <div className="p-2.5 rounded-sm bg-surface border border-rule text-ink font-medium tabular-nums">
              {userFullName || username || `#${userLoginId}`} (ID: {userLoginId})
            </div>
          </div>

          <div>
            <label className="block text-dim mb-1">
              Đơn vị công tác <span className="text-bad">*</span>
            </label>
            <select
              required
              value={createForm.orgNodeId}
              onChange={(e) => setCreateForm({ ...createForm, orgNodeId: e.target.value })}
              className="w-full p-2.5 rounded-sm bg-surface border border-rule text-ink focus:border-brand text-sm"
            >
              <option value="">-- Chọn đơn vị / phòng ban / khoa --</option>
              {orgNodes.map((node) => (
                <option key={node.id} value={node.id}>
                  {node.displayName || `${node.prefix || ''}${node.nameVn} (${node.code})`}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-dim mb-1">
              Chức vụ bổ nhiệm <span className="text-bad">*</span>
            </label>
            <select
              required
              value={createForm.positionCd}
              onChange={(e) => setCreateForm({ ...createForm, positionCd: e.target.value })}
              className="w-full p-2.5 rounded-sm bg-surface border border-rule text-ink focus:border-brand text-sm cursor-pointer"
            >
              <option value="">-- Chọn chức vụ bổ nhiệm --</option>
              {POSITION_OPTIONS.map((opt) => (
                <option key={opt.code} value={opt.code}>
                  {opt.label} ({opt.code})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="flex items-center gap-2 cursor-pointer pt-1">
              <input
                type="checkbox"
                checked={createForm.isPrimary}
                onChange={(e) => setCreateForm({ ...createForm, isPrimary: e.target.checked })}
                className="rounded-sm border-rule text-brand focus:ring-brand w-4 h-4 cursor-pointer"
              />
              <span className="text-ink font-medium">Là chức vụ chính</span>
              <span className="text-dim text-xs">(Đơn vị công tác chủ đạo của cán bộ)</span>
            </label>
          </div>

          <div>
            <label className="block text-dim mb-1">Số quyết định bổ nhiệm</label>
            <input
              type="text"
              value={createForm.decisionNumber}
              onChange={(e) => setCreateForm({ ...createForm, decisionNumber: e.target.value })}
              placeholder="VD: 123/QĐ-ĐHDL (không bắt buộc)"
              className="w-full p-2.5 rounded-sm bg-surface border border-rule text-ink focus:border-brand text-sm"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-dim mb-1">
                Ngày bắt đầu hiệu lực <span className="text-bad">*</span>
              </label>
              <input
                type="date"
                required
                value={createForm.effectiveFrom}
                onChange={(e) => {
                  const newFrom = e.target.value
                  setCreateForm({
                    ...createForm,
                    effectiveFrom: newFrom,
                    effectiveTo: computeEndDate(newFrom, 5),
                  })
                }}
                className="w-full p-2.5 rounded-sm bg-surface border border-rule text-ink focus:border-brand text-sm"
              />
            </div>
            <div>
              <label className="block text-dim mb-1">
                Ngày kết thúc hiệu lực <span className="text-bad">*</span>
              </label>
              <input
                type="date"
                required
                value={createForm.effectiveTo}
                onChange={(e) => setCreateForm({ ...createForm, effectiveTo: e.target.value })}
                className="w-full p-2.5 rounded-sm bg-surface border border-rule text-ink focus:border-brand text-sm"
              />
            </div>
          </div>

          <div className="flex items-center gap-1.5 pt-1 text-xs text-dim">
            <span className="text-dim">Nhiệm kỳ:</span>
            <button
              type="button"
              onClick={() =>
                setCreateForm({
                  ...createForm,
                  effectiveTo: computeEndDate(createForm.effectiveFrom || defaultFrom, 5),
                })
              }
              className="px-2 py-0.5 rounded-sm bg-surface hover:bg-surface-dim border border-rule text-brand font-medium cursor-pointer"
            >
              5 năm (Tiêu chuẩn)
            </button>
            <button
              type="button"
              onClick={() =>
                setCreateForm({
                  ...createForm,
                  effectiveTo: computeEndDate(createForm.effectiveFrom || defaultFrom, 3),
                })
              }
              className="px-2 py-0.5 rounded-sm bg-surface hover:bg-surface-dim border border-rule hover:text-ink cursor-pointer"
            >
              3 năm
            </button>
            <button
              type="button"
              onClick={() =>
                setCreateForm({
                  ...createForm,
                  effectiveTo: computeEndDate(createForm.effectiveFrom || defaultFrom, 1),
                })
              }
              className="px-2 py-0.5 rounded-sm bg-surface hover:bg-surface-dim border border-rule hover:text-ink cursor-pointer"
            >
              1 năm
            </button>
          </div>

          <div className="flex justify-end gap-2.5 pt-3 border-t border-rule">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="px-4 py-2 rounded-sm bg-surface border border-rule text-dim hover:text-ink text-sm cursor-pointer"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-4 py-2 rounded-sm bg-brand text-white hover:bg-brand-dim text-sm cursor-pointer disabled:opacity-50 font-medium"
            >
              {submitting ? 'Đang lưu...' : 'Lưu quyết định'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

