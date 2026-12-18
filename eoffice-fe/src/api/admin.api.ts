import { api } from './axios'
import type {
  AdminUser,
  ApiQuery,
  BaseResponse,
  CreateAdminUserRequest,
  PageResponse,
  UpdateAdminUserRequest,
  UpdateAdminUserRoleRequest,
} from './types'

export interface AdminUserFilter extends ApiQuery {
  keyword?: string
  role?: AdminUser['role']
  userStatusCd?: string
  deleted?: boolean
  page?: number
  size?: number
  sort?: string
  sortBy?: string
  sortDirection?: 'ASC' | 'DESC'
}

export const adminApi = {
  listUsers: async (filter?: AdminUserFilter) => {
    const params = filter ? { ...filter } : {}
    Object.keys(params).forEach((key) => {
      const k = key as keyof typeof params
      if (params[k] === '' || params[k] === undefined) {
        delete params[k]
      }
    })
    // Backend /admin/users là 1-based (page >= 1) theo BaseFilterRequest
    params.page = Math.max(1, Number(params.page || 1))
    const response = await api.get<BaseResponse<PageResponse<AdminUser>>>('/admin/users', {
      params,
    })
    return (response.data?.data ?? response.data) as PageResponse<AdminUser>
  },
  getUser: async (id: number | string) => {
    const response = await api.get<BaseResponse<AdminUser>>(`/admin/users/${id}`)
    return (response.data?.data ?? response.data) as AdminUser
  },
  createUser: async (payload: CreateAdminUserRequest) => {
    const response = await api.post<BaseResponse<AdminUser>>('/admin/users', payload)
    return (response.data?.data ?? response.data) as AdminUser
  },
  updateUser: async (id: number | string, payload: UpdateAdminUserRequest) => {
    const response = await api.put<BaseResponse<AdminUser>>(`/admin/users/${id}`, payload)
    return (response.data?.data ?? response.data) as AdminUser
  },
  updateUserRole: async (id: number | string, payload: UpdateAdminUserRoleRequest) => {
    const response = await api.post<BaseResponse<AdminUser>>(`/admin/users/${id}/role`, payload)
    return (response.data?.data ?? response.data) as AdminUser
  },
  lockUser: async (id: number | string) => {
    const response = await api.post<BaseResponse<string>>(`/admin/users/${id}/lock`)
    return (response.data?.data ?? response.data) as string
  },
  unlockUser: async (id: number | string) => {
    const response = await api.post<BaseResponse<string>>(`/admin/users/${id}/unlock`)
    return (response.data?.data ?? response.data) as string
  },
  banUser: async (id: number | string) => {
    const response = await api.post<BaseResponse<string>>(`/admin/users/${id}/ban`)
    return (response.data?.data ?? response.data) as string
  },
  activateUser: async (id: number | string) => {
    const response = await api.post<BaseResponse<string>>(`/admin/users/${id}/activate`)
    return (response.data?.data ?? response.data) as string
  },
  deleteUser: async (id: number | string) => {
    const response = await api.delete<BaseResponse<string>>(`/admin/users/${id}`)
    return (response.data?.data ?? response.data) as string
  },
  restoreUser: async (id: number | string) => {
    const response = await api.post<BaseResponse<string>>(`/admin/users/${id}/restore`)
    return (response.data?.data ?? response.data) as string
  },
}

export { positionAssignmentsApi } from './positionAssignments.api'
export { adminPkiApi } from './adminPki.api'
export default adminApi
