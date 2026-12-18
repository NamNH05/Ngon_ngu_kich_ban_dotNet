import { api } from './axios'
import { normalizePositionCode } from '../constants/positions'
import type {
  BaseResponse,
  DismissPositionAssignmentRequest,
  PageResponse,
  PositionAssignmentCreateRequest,
  PositionAssignmentFilterParams,
  PositionAssignmentResponse,
  PositionAssignmentUpdateRequest,
} from './types'

/**
 * Phân hệ 4: Quản lý quyết định bổ nhiệm chức vụ (/position-assignments)
 * Quyền hạn: ADMIN hoặc SYSTEM_ADMIN.
 * Dữ liệu là căn cứ pháp lý để tự động xác định chức danh (positionName),
 * chức vụ (positionCd) và đơn vị công tác (orgNodeNameVn) khi cán bộ thực hiện
 * Ký nháy PDF (initial-sign) và Ký số phát hành PKI (sign-and-publish).
 */
export const positionAssignmentsApi = {
  /**
   * Danh sách tất cả quyết định bổ nhiệm của một tài khoản (phân trang 0-based)
   */
  listByUser: async (userLoginId: number | string, params?: PositionAssignmentFilterParams) => {
    const cleanParams: PositionAssignmentFilterParams = {
      page: 0,
      size: 50,
      ...(params || {}),
    }
    if (cleanParams.page !== undefined && Number(cleanParams.page) >= 1) {
      // Chuẩn hóa 0-based của Spring Data
      cleanParams.page = Math.max(0, Number(cleanParams.page) - 1)
    }
    const response = await api.get<BaseResponse<PageResponse<PositionAssignmentResponse>>>(
      `/position-assignments/user/${userLoginId}`,
      { params: cleanParams }
    )
    return (response.data?.data ?? response.data) as PageResponse<PositionAssignmentResponse>
  },

  /**
   * Danh sách quyết định bổ nhiệm trong một đơn vị tổ chức (phân trang 0-based)
   */
  listByOrgNode: async (orgNodeId: number | string, params?: PositionAssignmentFilterParams) => {
    const cleanParams: PositionAssignmentFilterParams = {
      page: 0,
      size: 50,
      ...(params || {}),
    }
    if (cleanParams.page !== undefined && Number(cleanParams.page) >= 1) {
      cleanParams.page = Math.max(0, Number(cleanParams.page) - 1)
    }
    const response = await api.get<BaseResponse<PageResponse<PositionAssignmentResponse>>>(
      `/position-assignments/org-node/${orgNodeId}`,
      { params: cleanParams }
    )
    return (response.data?.data ?? response.data) as PageResponse<PositionAssignmentResponse>
  },

  /**
   * Danh sách quyết định bổ nhiệm đang có hiệu lực tại thời điểm chỉ định
   */
  listActiveByUser: async (
    userLoginId: number | string,
    atTime?: string,
    params?: PositionAssignmentFilterParams
  ) => {
    let formattedAtTime = atTime
    if (formattedAtTime && !formattedAtTime.includes('T')) {
      formattedAtTime = `${formattedAtTime}T00:00:00Z`
    }
    const cleanParams: PositionAssignmentFilterParams = {
      page: 0,
      size: 50,
      ...(params || {}),
      ...(formattedAtTime ? { atTime: formattedAtTime } : {}),
    }
    if (cleanParams.page !== undefined && Number(cleanParams.page) >= 1) {
      cleanParams.page = Math.max(0, Number(cleanParams.page) - 1)
    }
    const response = await api.get<BaseResponse<PageResponse<PositionAssignmentResponse>>>(
      `/position-assignments/user/${userLoginId}/active`,
      { params: cleanParams }
    )
    return (response.data?.data ?? response.data) as PageResponse<PositionAssignmentResponse>
  },

  /**
   * Chi tiết một quyết định bổ nhiệm theo ID
   */
  getById: async (id: number | string) => {
    const response = await api.get<BaseResponse<PositionAssignmentResponse>>(
      `/position-assignments/${id}`
    )
    return (response.data?.data ?? response.data) as PositionAssignmentResponse
  },

  /**
   * Tạo quyết định bổ nhiệm mới cho tài khoản tại đơn vị
   */
  create: async (payload: PositionAssignmentCreateRequest) => {
    let effectiveFrom = payload.effectiveFrom
    let effectiveTo = payload.effectiveTo

    if (!effectiveFrom) {
      effectiveFrom = new Date().toISOString()
    } else if (!effectiveFrom.includes('T')) {
      effectiveFrom = `${effectiveFrom}T00:00:00Z`
    }

    if (!effectiveTo) {
      // Mặc định thời hạn nhiệm kỳ 5 năm (Nghị định 115/2020) tránh DB NOT NULL hoặc NPE backend
      const d = new Date(effectiveFrom)
      d.setFullYear(d.getFullYear() + 5)
      d.setDate(d.getDate() - 1)
      effectiveTo = `${d.toISOString().slice(0, 10)}T23:59:59Z`
    } else if (!effectiveTo.includes('T')) {
      effectiveTo = `${effectiveTo}T23:59:59Z`
    }

    const rawPositionCd = String(payload.positionCd || '').trim()
    const cleanPayload: Record<string, unknown> = {
      userLoginId: Number(payload.userLoginId),
      orgNodeId: Number(payload.orgNodeId),
      positionCd: normalizePositionCode(rawPositionCd) || rawPositionCd.toUpperCase(),
      effectiveFrom,
      effectiveTo,
    }
    const response = await api.post<BaseResponse<PositionAssignmentResponse>>(
      '/position-assignments',
      cleanPayload
    )
    return (response.data?.data ?? response.data) as PositionAssignmentResponse
  },

  /**
   * Cập nhật quyết định bổ nhiệm (gia hạn thời hạn hoặc cập nhật ghi chú)
   */
  update: async (id: number | string, payload: PositionAssignmentUpdateRequest) => {
    const cleanPayload: Record<string, unknown> = { ...payload }
    if (cleanPayload.effectiveTo && typeof cleanPayload.effectiveTo === 'string') {
      cleanPayload.effectiveTo = cleanPayload.effectiveTo.includes('T')
        ? cleanPayload.effectiveTo
        : `${cleanPayload.effectiveTo}T23:59:59Z`
    }
    if (cleanPayload.actualDismissalDate && typeof cleanPayload.actualDismissalDate === 'string') {
      cleanPayload.actualDismissalDate = cleanPayload.actualDismissalDate.includes('T')
        ? cleanPayload.actualDismissalDate
        : `${cleanPayload.actualDismissalDate}T23:59:59Z`
    }
    const response = await api.put<BaseResponse<PositionAssignmentResponse>>(
      `/position-assignments/${id}`,
      cleanPayload
    )
    return (response.data?.data ?? response.data) as PositionAssignmentResponse
  },

  /**
   * Miễn nhiệm sớm chức vụ trước ngày hết hiệu lực
   */
  dismiss: async (id: number | string, payload: DismissPositionAssignmentRequest) => {
    let dismissalDate = payload.actualDismissalDate
    if (dismissalDate && !dismissalDate.includes('T')) {
      dismissalDate = `${dismissalDate}T23:59:59Z`
    }
    const cleanPayload: DismissPositionAssignmentRequest = {
      actualDismissalDate: dismissalDate,
      dismissalReasonCd: String(payload.dismissalReasonCd || 'DISMISSED_EARLY').trim(),
      dismissalNote: payload.dismissalNote?.trim() || undefined,
    }
    const response = await api.post<BaseResponse<void>>(
      `/position-assignments/${id}/dismiss`,
      cleanPayload
    )
    return response.data?.data ?? null
  },

  /**
   * Xóa mềm quyết định bổ nhiệm (delete_flg = true)
   */
  delete: async (id: number | string) => {
    const response = await api.delete<BaseResponse<void>>(`/position-assignments/${id}`)
    return response.data?.data ?? null
  },
}

export default positionAssignmentsApi
