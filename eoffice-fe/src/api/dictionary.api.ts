import { api } from './axios'
import type {
  ApiQuery,
  BaseResponse,
  CreateDictionaryItemRequest,
  DictionaryItem,
  PageResponse,
  UpdateDictionaryItemRequest,
} from './types'

export interface DictionaryItemFilter extends ApiQuery {
  groupCd?: string
  itemCd?: string
  nameVn?: string
  nameEn?: string
  activeFlg?: boolean
  page?: number
  size?: number
  sortBy?: string
  sortDirection?: 'ASC' | 'DESC'
}

export const dictionaryApi = {
  list: async (filter?: DictionaryItemFilter) => {
    const params = filter ? { ...filter } : undefined
    // Backend /dictionary-items là 1-based (page >= 1) theo BaseFilterRequest
    if (params) {
      params.page = Math.max(1, Number(params.page || 1))
    }
    const response = await api.get<BaseResponse<PageResponse<DictionaryItem>>>('/dictionary-items', {
      params,
    })
    return (response.data?.data ?? response.data) as PageResponse<DictionaryItem>
  },
  getById: async (id: number | string) => {
    const response = await api.get<BaseResponse<DictionaryItem>>(`/dictionary-items/${id}`)
    return (response.data?.data ?? response.data) as DictionaryItem
  },
  lookupByGroups: async (groups: string[]) => {
    const response = await api.get<BaseResponse<DictionaryItem[]>>('/dictionary-items/lookup-by-groups', {
      params: { groups: groups.join(',') },
    })
    return (response.data?.data ?? response.data) as DictionaryItem[]
  },
  create: async (payload: CreateDictionaryItemRequest) => {
    const response = await api.post<BaseResponse<DictionaryItem>>('/dictionary-items', payload)
    return (response.data?.data ?? response.data) as DictionaryItem
  },
  update: async (id: number | string, payload: UpdateDictionaryItemRequest) => {
    const response = await api.put<BaseResponse<DictionaryItem>>(`/dictionary-items/${id}`, payload)
    return (response.data?.data ?? response.data) as DictionaryItem
  },
  delete: async (id: number | string) => {
    const response = await api.delete<BaseResponse<string>>(`/dictionary-items/${id}`)
    return (response.data?.data ?? response.data) as string
  },
  batchDelete: async (ids: (number | string)[]) => {
    const response = await api.post<BaseResponse<number>>('/dictionary-items/batch-delete', { ids })
    return (response.data?.data ?? response.data) as number
  },
}

export default dictionaryApi
