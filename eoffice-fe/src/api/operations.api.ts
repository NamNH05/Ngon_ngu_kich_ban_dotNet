import { api } from './axios'
import type { BaseResponse, ChangeHistoryLogResponse, PageResponse, UserAuditLogResponse } from './types'

export const auditLogsApi = {
  list: async (params?: {
    username?: string
    requestUri?: string
    methodName?: string
    httpMethod?: string
    clientIp?: string
    createdFrom?: string
    createdTo?: string
    page?: number
    size?: number
    sortBy?: string
    sortDirection?: 'ASC' | 'DESC'
  }): Promise<PageResponse<UserAuditLogResponse>> => {
    const cleanedParams = params ? { ...params } : {}
    Object.keys(cleanedParams).forEach((key) => {
      const k = key as keyof typeof cleanedParams
      if (cleanedParams[k] === '' || cleanedParams[k] === undefined) {
        delete cleanedParams[k]
      }
    })
    // Phân hệ Audit Logs là 1-based theo BaseFilterRequest của backend
    cleanedParams.page = Math.max(1, Number(cleanedParams.page || 1))
    // Backend chỉ chấp nhận sortBy = 'createdDate'
    cleanedParams.sortBy = 'createdDate'
    if (!cleanedParams.sortDirection) {
      cleanedParams.sortDirection = 'DESC'
    }
    const res = await api.get<BaseResponse<PageResponse<UserAuditLogResponse>>>('/audit-logs', { params: cleanedParams })
    return (res.data?.data ?? res.data) as PageResponse<UserAuditLogResponse>
  },
}

export const changeHistoryLogsApi = {
  list: async (params?: {
    tableName?: string
    objectId?: string
    changedBy?: string
    action?: string
    changedFrom?: string
    createdFrom?: string
    changedTo?: string
    createdTo?: string
    page?: number
    size?: number
    sortBy?: string
    sortDirection?: 'ASC' | 'DESC'
  }): Promise<PageResponse<ChangeHistoryLogResponse>> => {
    const cleanedParams = params ? { ...params } : {}
    Object.keys(cleanedParams).forEach((key) => {
      const k = key as keyof typeof cleanedParams
      if (cleanedParams[k] === '' || cleanedParams[k] === undefined) {
        delete cleanedParams[k]
      }
    })
    // 1-based pagination
    cleanedParams.page = Math.max(1, Number(cleanedParams.page || 1))
    // Backend chỉ chấp nhận duy nhất trường 'changedAt'
    cleanedParams.sortBy = 'changedAt'
    if (!cleanedParams.sortDirection) {
      cleanedParams.sortDirection = 'DESC'
    }
    const res = await api.get<BaseResponse<PageResponse<ChangeHistoryLogResponse>>>('/change-history-logs', { params: cleanedParams })
    return (res.data?.data ?? res.data) as PageResponse<ChangeHistoryLogResponse>
  },
}

export default {
  auditLogsApi,
  changeHistoryLogsApi,
}
