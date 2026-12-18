import { api } from './axios'
import type {
  ApiQuery,
  BaseResponse,
  CreateOrgNodeRequest,
  OrgNodeResponse,
  UpdateOrgNodeRequest,
} from './types'

export interface OrgNodeFilter extends ApiQuery {
  code?: string
  nameVn?: string
  typeCd?: string
}

export const orgNodesApi = {
  list: async (filter?: OrgNodeFilter): Promise<OrgNodeResponse[]> => {
    const response = await api.get<BaseResponse<OrgNodeResponse[]>>('/org-nodes', { params: filter })
    return (response.data?.data ?? response.data) as OrgNodeResponse[]
  },
  getById: async (id: number | string): Promise<OrgNodeResponse> => {
    const response = await api.get<BaseResponse<OrgNodeResponse>>(`/org-nodes/${id}`)
    return (response.data?.data ?? response.data) as OrgNodeResponse
  },
  children: async (id: number | string): Promise<OrgNodeResponse[]> => {
    const response = await api.get<BaseResponse<OrgNodeResponse[]>>(`/org-nodes/${id}/children`)
    return (response.data?.data ?? response.data) as OrgNodeResponse[]
  },
  roots: async (): Promise<OrgNodeResponse[]> => {
    const response = await api.get<BaseResponse<OrgNodeResponse[]>>('/org-nodes/roots')
    return (response.data?.data ?? response.data) as OrgNodeResponse[]
  },
  create: async (payload: CreateOrgNodeRequest): Promise<OrgNodeResponse> => {
    const response = await api.post<BaseResponse<OrgNodeResponse>>('/org-nodes', payload)
    return (response.data?.data ?? response.data) as OrgNodeResponse
  },
  update: async (id: number | string, payload: UpdateOrgNodeRequest): Promise<OrgNodeResponse> => {
    const cleanPayload: Record<string, unknown> = {
      nameVn: payload.nameVn,
      nameEn: payload.nameEn || undefined,
      parentId: payload.parentId ? Number(payload.parentId) : null,
      orgOrder: payload.orgOrder !== undefined ? Number(payload.orgOrder) : undefined,
    }
    const response = await api.put<BaseResponse<OrgNodeResponse>>(`/org-nodes/${id}`, cleanPayload)
    return (response.data?.data ?? response.data) as OrgNodeResponse
  },
  delete: async (id: number | string): Promise<void> => {
    await api.delete<BaseResponse<void>>(`/org-nodes/${id}`)
  },
}

export default orgNodesApi
