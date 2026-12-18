// Phần quản lý các quyết định bổ nhiệm chức vụ và miễn nhiệm của cán bộ
import { useCallback, useEffect, useState } from 'react'
import positionAssignmentsApi from '../../api/positionAssignments.api'
import orgNodesApi from '../../api/orgNodes.api'
import type { OrgNode, PositionAssignmentResponse } from '../../api/types'
import { getPositionLabel } from '../../constants/positions'
import { getErrorMessage } from '../../constants/errorCodes'
import { flattenOrgNodes, DEFAULT_COMPLETE_ORG_NODES, type FlatOrgNodeOption } from '../../utils/orgNodes'
import { formatDate, parseFlexibleDate } from '../../utils/format'
import ConfirmModal from '../common/ConfirmModal'
import StatusBadge, { type StatusBadgeVariant } from '../common/StatusBadge'
import { toast } from '../common/toast'
import PositionAssignmentModal from './PositionAssignmentModal'

interface PositionAssignmentsSectionProps {
  userLoginId: number
  username?: string
  userFullName?: string
}

// Hiển thị danh sách bổ nhiệm, tạo mới, gia hạn, miễn nhiệm và xóa mềm
export default function PositionAssignmentsSection({
  userLoginId,
  username,
  userFullName,
}: PositionAssignmentsSectionProps) {
  const [assignments, setAssignments] = useState<PositionAssignmentResponse[]>([])
  const [orgNodes, setOrgNodes] = useState<FlatOrgNodeOption[]>(() => flattenOrgNodes(DEFAULT_COMPLETE_ORG_NODES))
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [deleteId, setDeleteId] = useState<number | null>(null)
  const [deleting, setDeleting] = useState(false)

  // Tính ngày kết thúc nhiệm kỳ mặc định (5 năm theo Nghị định 115/2020)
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

  const defaultFrom = new Date().toISOString().slice(0, 10)
  const defaultTo = computeEndDate(defaultFrom, 5)

  const [showCreateModal, setShowCreateModal] = useState(false)

  // Trạng thái hộp thoại miễn nhiệm sớm
  const [dismissTarget, setDismissTarget] = useState<PositionAssignmentResponse | null>(null)
  const [dismissSubmitting, setDismissSubmitting] = useState(false)
  const [dismissForm, setDismissForm] = useState({
    actualDismissalDate: new Date().toISOString().slice(0, 10),
    dismissalReasonCd: 'DISMISSED_EARLY',
    dismissalNote: '',
  })

  // Trạng thái hộp thoại gia hạn / sửa thời hạn bổ nhiệm
  const [editTarget, setEditTarget] = useState<PositionAssignmentResponse | null>(null)
  const [editSubmitting, setEditSubmitting] = useState(false)
  const [editForm, setEditForm] = useState({
    effectiveTo: '',
    dismissalNote: '',
  })

  const [filterTab, setFilterTab] = useState<'ALL' | 'ACTIVE' | 'INACTIVE'>('ALL')

  // Nạp danh sách quyết định bổ nhiệm của người dùng
  const loadAssignments = useCallback(async () => {
    const numId = Number(userLoginId)
    if (!Number.isFinite(numId) || numId <= 0) return
    setLoading(true)
    setError('')
    try {
      const res = await positionAssignmentsApi.listByUser(numId, { page: 0, size: 50 })
      const list = Array.isArray(res) ? res : res?.content || []
      setAssignments(list)
    } catch (err: unknown) {
      try {
        const activeRes = await positionAssignmentsApi.listActiveByUser(numId, undefined, { page: 0, size: 50 })
        const list = Array.isArray(activeRes) ? activeRes : activeRes?.content || []
        setAssignments(list)
        return
      } catch {
        // Fallback thất bại
      }
      const resp = (err as { response?: { data?: { message?: string; code?: string; errorCode?: string } } })?.response?.data
      const message = getErrorMessage(resp?.errorCode || resp?.code, resp?.message)
      setError(message || 'Không thể tải danh sách quyết định bổ nhiệm.')
    } finally {
      setLoading(false)
    }
  }, [userLoginId])

  useEffect(() => {
    orgNodesApi
      .list()
      .then((data) => {
        const rawList = Array.isArray(data) ? data : ((data as { content?: OrgNode[] })?.content || [])
        setOrgNodes(flattenOrgNodes(rawList.length > 0 ? (rawList as OrgNode[]) : DEFAULT_COMPLETE_ORG_NODES))
      })
      .catch(() => {
        setOrgNodes(flattenOrgNodes(DEFAULT_COMPLETE_ORG_NODES))
      })
  }, [])

  useEffect(() => {
    if (userLoginId) {
      void loadAssignments()
    }
  }, [userLoginId, loadAssignments])

  // Xử lý miễn nhiệm chức vụ trước thời hạn
  const handleDismiss = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!dismissTarget) return
    setDismissSubmitting(true)
    setError('')
    try {
      await positionAssignmentsApi.dismiss(dismissTarget.id, {
        actualDismissalDate: dismissForm.actualDismissalDate
          ? `${dismissForm.actualDismissalDate}T23:59:59Z`
          : new Date().toISOString(),
        dismissalReasonCd: dismissForm.dismissalReasonCd,
        dismissalNote: dismissForm.dismissalNote,
      })
      toast.success(`Đã miễn nhiệm chức vụ của quyết định #${dismissTarget.id}!`)
      setDismissTarget(null)
      await loadAssignments()
    } catch (err: unknown) {
      const resp = (err as { response?: { data?: { message?: string; code?: string; errorCode?: string } } })?.response?.data
      const message = getErrorMessage(resp?.errorCode || resp?.code, resp?.message)
      setError(message)
    } finally {
      setDismissSubmitting(false)
    }
  }

  const handleOpenEdit = (item: PositionAssignmentResponse) => {
    setError('')
    setEditTarget(item)
    const parsedEnd = parseFlexibleDate(item.effectiveTo)
    const curEnd = parsedEnd
      ? parsedEnd.toISOString().slice(0, 10)
      : typeof item.effectiveTo === 'string'
      ? item.effectiveTo.slice(0, 10)
      : defaultTo
    setEditForm({
      effectiveTo: curEnd,
      dismissalNote: item.dismissalNote || '',
    })
  }

  // Lưu gia hạn hoặc điều chỉnh thời hạn bổ nhiệm
  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editTarget) return
    setEditSubmitting(true)
    setError('')
    try {
      await positionAssignmentsApi.update(editTarget.id, {
        effectiveTo: editForm.effectiveTo,
        dismissalNote: editForm.dismissalNote.trim() || undefined,
      })
      toast.success(`Cập nhật / Gia hạn thời hạn bổ nhiệm #${editTarget.id} thành công!`)
      setEditTarget(null)
      await loadAssignments()
    } catch (err: unknown) {
      const resp = (err as { response?: { data?: { message?: string; code?: string; errorCode?: string } } })?.response?.data
      const message = getErrorMessage(resp?.errorCode || resp?.code, resp?.message)
      setError(message)
    } finally {
      setEditSubmitting(false)
    }
  }

  // Thực thi xóa mềm quyết định bổ nhiệm sau khi xác nhận
  const handleConfirmDelete = async () => {
    if (deleteId === null) return
    setDeleting(true)
    setError('')
    try {
      await positionAssignmentsApi.delete(deleteId)
      toast.success('Đã xóa mềm quyết định bổ nhiệm!')
      setDeleteId(null)
      await loadAssignments()
    } catch (err: unknown) {
      const resp = (err as { response?: { data?: { message?: string; code?: string; errorCode?: string } } })?.response?.data
      toast.error(getErrorMessage(resp?.errorCode || resp?.code, resp?.message))
    } finally {
      setDeleting(false)
    }
  }

  const isAssignmentActive = (item: PositionAssignmentResponse) => {
    if (item.deleteFlg) return false
    if (item.actualDismissalDate) return false
    const now = new Date()
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0).getTime()
    const todayEnd = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999).getTime()

    const fromDate = parseFlexibleDate(item.effectiveFrom)
    const toDate = parseFlexibleDate(item.effectiveTo)

    if (fromDate && fromDate.getTime() > todayEnd) return false
    if (toDate && toDate.getTime() < todayStart) return false

    return true
  }

  // Xác định nhãn và biến thể StatusBadge cho quyết định bổ nhiệm
  const getAssignmentStatusInfo = (item: PositionAssignmentResponse): { label: string; variant: StatusBadgeVariant; title: string } => {
    if (item.deleteFlg) {
      return {
        label: 'Đã xóa mềm',
        variant: 'neutral',
        title: 'Quyết định bổ nhiệm đã bị xóa mềm khỏi hệ thống',
      }
    }
    if (item.actualDismissalDate) {
      return {
        label: `Đã miễn nhiệm (${formatDate(item.actualDismissalDate)})`,
        variant: 'warn',
        title: `Lý do: ${item.dismissalNote || item.dismissalReasonCd || 'Miễn nhiệm'}`,
      }
    }

    const now = new Date()
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0).getTime()
    const todayEnd = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999).getTime()

    const fromDate = parseFlexibleDate(item.effectiveFrom)
    const toDate = parseFlexibleDate(item.effectiveTo)

    if (fromDate && fromDate.getTime() > todayEnd) {
      return {
        label: 'Chưa có hiệu lực',
        variant: 'accent',
        title: `Có hiệu lực từ ngày ${formatDate(item.effectiveFrom)}`,
      }
    }

    if (toDate && toDate.getTime() < todayStart) {
      return {
        label: 'Hết hiệu lực',
        variant: 'neutral',
        title: `Đã hết hạn vào ngày ${formatDate(item.effectiveTo)}`,
      }
    }

    return {
      label: 'Đang hiệu lực',
      variant: 'ok',
      title: 'Quyết định bổ nhiệm đang có hiệu lực thi hành',
    }
  }

  const activeCount = assignments.filter((a) => isAssignmentActive(a)).length
  const inactiveCount = assignments.length - activeCount

  const displayAssignments = assignments.filter((item) => {
    if (filterTab === 'ALL') return true
    if (filterTab === 'ACTIVE') return isAssignmentActive(item)
    if (filterTab === 'INACTIVE') return !isAssignmentActive(item)
    return true
  })

  return (
    <section className="bg-canvas border border-rule rounded-sm p-5 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-ink font-semibold text-base">Quyết định bổ nhiệm chức vụ</h2>
            <StatusBadge variant="accent" showDot={false} className="tabular-nums">
              {assignments.length} quyết định
            </StatusBadge>
          </div>
          <p className="text-dim text-sm mt-0.5">
            Căn cứ pháp lý xác định chức vụ và đơn vị của cán bộ khi thực hiện ký duyệt văn bản.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setError('')
            setShowCreateModal(true)
          }}
          className="inline-flex items-center justify-center px-3.5 py-2 rounded-sm text-sm font-medium bg-brand text-white hover:bg-brand-dim cursor-pointer transition-colors shrink-0"
        >
          Thêm quyết định bổ nhiệm
        </button>
      </div>

      {/* Bộ lọc trạng thái */}
      <div className="flex gap-2 border-b border-rule pb-2 text-xs overflow-x-auto">
        {[
          { key: 'ALL', label: 'Tất cả quyết định', count: assignments.length },
          { key: 'ACTIVE', label: 'Đang hiệu lực', count: activeCount },
          { key: 'INACTIVE', label: 'Chưa hiệu lực / Hết hạn / Miễn nhiệm', count: inactiveCount },
        ].map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => setFilterTab(tab.key as typeof filterTab)}
            className={`px-3 py-1.5 rounded-sm font-medium cursor-pointer transition-colors flex items-center gap-1.5 whitespace-nowrap ${
              filterTab === tab.key
                ? 'bg-brand text-white font-semibold'
                : 'bg-surface text-dim hover:text-ink border border-rule'
            }`}
          >
            <span>{tab.label}</span>
            <span
              className={`px-1.5 py-0.5 rounded-sm font-mono tabular-nums text-xs ${
                filterTab === tab.key ? 'bg-canvas/20 text-white font-bold' : 'bg-surface-dim text-dim border border-rule'
              }`}
            >
              {tab.count}
            </span>
          </button>
        ))}
      </div>

      {error && (
        <div className="p-3.5 rounded-sm bg-bad/5 border border-bad/30 text-bad text-sm flex items-center justify-between">
          <span>{error}</span>
          <div className="flex items-center gap-3">
            <button type="button" onClick={() => void loadAssignments()} className="text-bad hover:underline font-medium cursor-pointer">
              Thử lại
            </button>
            <button type="button" onClick={() => setError('')} className="text-bad hover:underline cursor-pointer">
              Đóng
            </button>
          </div>
        </div>
      )}

      {loading ? (
        <div className="text-center py-6 text-faint text-sm">Đang tải danh sách quyết định bổ nhiệm...</div>
      ) : displayAssignments.length === 0 ? (
        <div className="text-center py-6 text-dim text-sm bg-surface border border-dashed border-rule rounded-sm">
          {filterTab === 'ALL'
            ? 'Tài khoản này chưa có quyết định bổ nhiệm nào. Nhấn "Thêm quyết định bổ nhiệm" để gán chức vụ và đơn vị.'
            : filterTab === 'ACTIVE'
            ? 'Không có quyết định bổ nhiệm nào đang hiệu lực tại thời điểm này.'
            : 'Không có quyết định bổ nhiệm nào chưa hiệu lực, đã miễn nhiệm hoặc hết hiệu lực.'}
        </div>
      ) : (
        <div className="overflow-x-auto rounded-sm border border-rule">
          <table className="w-full text-left text-sm min-w-[720px]">
            <thead className="bg-surface text-dim border-b border-rule font-medium text-xs">
              <tr>
                <th className="px-3.5 py-3">ID</th>
                <th className="px-3.5 py-3">Đơn vị công tác</th>
                <th className="px-3.5 py-3">Chức vụ (Mã)</th>
                <th className="px-3.5 py-3">Thời hạn hiệu lực</th>
                <th className="px-3.5 py-3">Trạng thái</th>
                <th className="px-3.5 py-3 text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-rule/60 text-ink">
              {displayAssignments.map((item) => {
                const status = getAssignmentStatusInfo(item)
                return (
                  <tr key={item.id} className="hover:bg-surface/60 transition-colors">
                    <td className="px-3.5 py-3 font-mono tabular-nums text-dim">#{item.id}</td>
                    <td className="px-3.5 py-3 font-medium">
                      {item.orgNodeNameVn || `Đơn vị #${item.orgNodeId}`}
                    </td>
                    <td className="px-3.5 py-3">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-brand font-mono text-xs bg-brand/5 border border-brand/30 px-2 py-0.5 rounded-sm">
                          {item.positionCd}
                        </span>
                        <span>{item.positionName || getPositionLabel(item.positionCd)}</span>
                      </div>
                    </td>
                    <td className="px-3.5 py-3 text-dim tabular-nums">
                      {formatDate(item.effectiveFrom)} - {formatDate(item.effectiveTo)}
                    </td>
                    <td className="px-3.5 py-3">
                      <span title={status.title}>
                        <StatusBadge variant={status.variant}>
                          {status.label}
                        </StatusBadge>
                      </span>
                    </td>
                    <td className="px-3.5 py-3 text-right whitespace-nowrap">
                      {!item.deleteFlg && (
                        <button
                          type="button"
                          onClick={() => handleOpenEdit(item)}
                          className="text-brand hover:underline mr-3 text-xs font-medium cursor-pointer"
                          title="Gia hạn hoặc điều chỉnh thời hạn bổ nhiệm"
                        >
                          Gia hạn / Sửa
                        </button>
                      )}
                      {!item.deleteFlg && !item.actualDismissalDate && (
                        <button
                          type="button"
                          onClick={() => {
                            setError('')
                            setDismissTarget(item)
                            setDismissForm({
                              actualDismissalDate: new Date().toISOString().slice(0, 10),
                              dismissalReasonCd: 'DISMISSED_EARLY',
                              dismissalNote: '',
                            })
                          }}
                          className="text-warn hover:underline mr-3 text-xs font-medium cursor-pointer"
                        >
                          Miễn nhiệm sớm
                        </button>
                      )}
                      {!item.deleteFlg && (
                        <button
                          type="button"
                          onClick={() => setDeleteId(item.id)}
                          className="text-bad hover:underline text-xs font-medium cursor-pointer"
                        >
                          Xóa
                        </button>
                      )}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Modal thêm quyết định bổ nhiệm */}
      <PositionAssignmentModal
        isOpen={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        onSuccess={(msg) => {
          if (msg) toast.success(msg)
          void loadAssignments()
        }}
        userLoginId={Number(userLoginId)}
        username={username}
        userFullName={userFullName}
        orgNodes={orgNodes}
      />

      {/* Modal miễn nhiệm sớm */}
      {dismissTarget && (
        <div className="fixed inset-0 z-50 bg-ink/40 flex items-center justify-center p-4">
          <div className="bg-canvas border border-rule rounded-sm max-w-md w-full p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-rule pb-3">
              <h3 className="font-semibold text-ink text-base">
                Miễn nhiệm sớm chức vụ
              </h3>
              <button
                type="button"
                onClick={() => setDismissTarget(null)}
                className="text-dim hover:text-ink cursor-pointer text-lg leading-none"
              >
                &times;
              </button>
            </div>

            {error && (
              <div className="p-3 rounded-sm bg-bad/5 border border-bad/30 text-bad text-xs flex items-center justify-between">
                <span>{error}</span>
                <button type="button" onClick={() => setError('')} className="text-bad ml-2 font-bold cursor-pointer text-sm leading-none">
                  &times;
                </button>
              </div>
            )}

            <form onSubmit={handleDismiss} className="space-y-3.5 text-sm">
              <p className="text-dim text-sm">
                Kết thúc bổ nhiệm chức vụ{' '}
                <strong className="text-ink">
                  {dismissTarget.positionName || getPositionLabel(dismissTarget.positionCd)}
                </strong>{' '}
                tại đơn vị{' '}
                <strong className="text-ink">{dismissTarget.orgNodeNameVn}</strong> trước ngày hết hạn.
              </p>

              <div>
                <label className="block text-dim mb-1">
                  Ngày miễn nhiệm thực tế <span className="text-bad">*</span>
                </label>
                <input
                  type="date"
                  required
                  value={dismissForm.actualDismissalDate}
                  onChange={(e) => setDismissForm({ ...dismissForm, actualDismissalDate: e.target.value })}
                  className="w-full p-2.5 rounded-sm bg-surface border border-rule text-ink focus:border-brand text-sm"
                />
              </div>

              <div>
                <label className="block text-dim mb-1">Lý do miễn nhiệm</label>
                <select
                  value={dismissForm.dismissalReasonCd}
                  onChange={(e) => setDismissForm({ ...dismissForm, dismissalReasonCd: e.target.value })}
                  className="w-full p-2.5 rounded-sm bg-surface border border-rule text-ink focus:border-brand text-sm"
                >
                  <option value="DISMISSED_EARLY">Miễn nhiệm trước thời hạn</option>
                  <option value="TRANSFER">Điều động công tác sang đơn vị khác</option>
                  <option value="RESIGNED">Xin thôi giữ chức vụ</option>
                  <option value="RETIRED">Nghỉ hưu theo chế độ</option>
                  <option value="OTHER">Lý do khác</option>
                </select>
              </div>

              <div>
                <label className="block text-dim mb-1">Ghi chú quyết định / Số hiệu văn bản</label>
                <textarea
                  rows={2}
                  value={dismissForm.dismissalNote}
                  onChange={(e) => setDismissForm({ ...dismissForm, dismissalNote: e.target.value })}
                  placeholder="Ví dụ: Theo Quyết định số 128/QĐ-ĐHEPU ngày 15/10/2026..."
                  className="w-full p-2.5 rounded-sm bg-surface border border-rule text-ink focus:border-brand text-sm"
                />
              </div>

              <div className="flex justify-end gap-2.5 pt-3 border-t border-rule">
                <button
                  type="button"
                  onClick={() => setDismissTarget(null)}
                  disabled={dismissSubmitting}
                  className="px-4 py-2 rounded-sm bg-surface border border-rule text-dim hover:text-ink text-sm cursor-pointer"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={dismissSubmitting}
                  className="px-4 py-2 rounded-sm bg-warn text-white hover:bg-warn/90 text-sm cursor-pointer disabled:opacity-50 font-medium"
                >
                  {dismissSubmitting ? 'Đang xử lý...' : 'Xác nhận miễn nhiệm'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal gia hạn / sửa thời hạn bổ nhiệm */}
      {editTarget && (
        <div className="fixed inset-0 z-50 bg-ink/40 flex items-center justify-center p-4">
          <div className="bg-canvas border border-rule rounded-sm max-w-md w-full p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-rule pb-3">
              <h3 className="font-semibold text-ink text-base tabular-nums">
                Gia hạn / Chỉnh sửa quyết định #{editTarget.id}
              </h3>
              <button
                type="button"
                onClick={() => setEditTarget(null)}
                className="text-dim hover:text-ink cursor-pointer text-lg leading-none"
              >
                &times;
              </button>
            </div>

            {error && (
              <div className="p-3 rounded-sm bg-bad/5 border border-bad/30 text-bad text-xs flex items-center justify-between">
                <span>{error}</span>
                <button type="button" onClick={() => setError('')} className="text-bad ml-2 font-bold cursor-pointer text-sm leading-none">
                  &times;
                </button>
              </div>
            )}

            <form onSubmit={handleEditSubmit} className="space-y-3.5 text-sm">
              <div className="p-3 bg-surface border border-rule rounded-sm space-y-1 text-xs">
                <div className="text-dim">Chức vụ: <strong className="text-ink">{editTarget.positionName || getPositionLabel(editTarget.positionCd)} ({editTarget.positionCd})</strong></div>
                <div className="text-dim">Đơn vị: <strong className="text-ink">{editTarget.orgNodeNameVn}</strong></div>
                <div className="text-dim">Hiệu lực từ: <span className="font-mono tabular-nums text-ink">{formatDate(editTarget.effectiveFrom)}</span></div>
              </div>

              <div>
                <label className="block text-dim mb-1">
                  Ngày hết hiệu lực mới <span className="text-bad">*</span>
                </label>
                <input
                  type="date"
                  required
                  value={editForm.effectiveTo}
                  onChange={(e) => setEditForm({ ...editForm, effectiveTo: e.target.value })}
                  className="w-full p-2.5 rounded-sm bg-surface border border-rule text-ink focus:border-brand text-sm"
                />
              </div>

              <div className="flex items-center gap-1.5 pt-1 text-xs text-dim flex-wrap">
                <span className="text-dim">Gia hạn thêm:</span>
                <button
                  type="button"
                  onClick={() => {
                    const baseDate = editForm.effectiveTo || defaultFrom
                    setEditForm({ ...editForm, effectiveTo: computeEndDate(baseDate, 5) })
                  }}
                  className="px-2 py-0.5 rounded-sm bg-surface hover:bg-surface-dim border border-rule text-brand font-medium cursor-pointer"
                >
                  +5 năm
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const baseDate = editForm.effectiveTo || defaultFrom
                    setEditForm({ ...editForm, effectiveTo: computeEndDate(baseDate, 3) })
                  }}
                  className="px-2 py-0.5 rounded-sm bg-surface hover:bg-surface-dim border border-rule hover:text-ink cursor-pointer"
                >
                  +3 năm
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const baseDate = editForm.effectiveTo || defaultFrom
                    setEditForm({ ...editForm, effectiveTo: computeEndDate(baseDate, 1) })
                  }}
                  className="px-2 py-0.5 rounded-sm bg-surface hover:bg-surface-dim border border-rule hover:text-ink cursor-pointer"
                >
                  +1 năm
                </button>
              </div>

              <div>
                <label className="block text-dim mb-1">Ghi chú quyết định / Căn cứ gia hạn</label>
                <textarea
                  rows={2}
                  value={editForm.dismissalNote}
                  onChange={(e) => setEditForm({ ...editForm, dismissalNote: e.target.value })}
                  placeholder="Ví dụ: Tái bổ nhiệm nhiệm kỳ 2 theo Quyết định số..."
                  className="w-full p-2.5 rounded-sm bg-surface border border-rule text-ink focus:border-brand text-sm"
                />
              </div>

              <div className="flex justify-end gap-2.5 pt-3 border-t border-rule">
                <button
                  type="button"
                  onClick={() => setEditTarget(null)}
                  disabled={editSubmitting}
                  className="px-4 py-2 rounded-sm bg-surface border border-rule text-dim hover:text-ink text-sm cursor-pointer"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={editSubmitting}
                  className="px-4 py-2 rounded-sm bg-brand text-white hover:bg-brand-dim text-sm cursor-pointer disabled:opacity-50 font-medium"
                >
                  {editSubmitting ? 'Đang lưu...' : 'Lưu gia hạn'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Hộp thoại xác nhận xóa mềm quyết định bổ nhiệm */}
      <ConfirmModal
        open={deleteId !== null}
        title="Xác nhận xóa quyết định bổ nhiệm"
        content="Bạn có chắc chắn muốn xóa mềm quyết định bổ nhiệm này? Hành động này sẽ lưu audit trace vào hệ thống."
        confirmText="Xác nhận xóa"
        cancelText="Hủy"
        variant="danger"
        loading={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteId(null)}
      />
    </section>
  )
}
