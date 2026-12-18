import { api } from './axios'
import type { ApiPayload, ApiQuery, PageResponse, StoredFileItem } from './types'

export const fileStorageApi = {
  list: async (params?: ApiQuery): Promise<PageResponse<StoredFileItem> | StoredFileItem[]> => {
    const res = await api.get('/file-storage', { params })
    const data = res.data?.data ?? res.data
    return data
  },
  getById: async (fileId: string, provider?: string): Promise<StoredFileItem> => {
    const res = await api.get(`/file-storage/${fileId}`, { params: { provider } })
    return res.data?.data ?? res.data
  },
  detail: async (fileId: string, provider?: string): Promise<StoredFileItem> => {
    const res = await api.get(`/file-storage/${fileId}/detail`, { params: { provider } })
    return res.data?.data ?? res.data
  },
  download: async (fileId: string, provider?: string): Promise<Blob> =>
    (await api.get(`/file-storage/${fileId}/download`, { params: { provider }, responseType: 'blob' })).data,
  upload: async (file: File, metadata?: ApiPayload, provider?: string): Promise<StoredFileItem> => {
    const formData = new FormData()
    formData.append('file', file)
    if (provider) {
      formData.append('provider', provider)
    }
    if (metadata && typeof metadata === 'object' && Object.keys(metadata).length > 0) {
      formData.append('metadata', JSON.stringify(metadata))
    }
    const response = await api.post('/file-storage/upload', formData, {
      params: provider ? { provider } : undefined,
    })
    return (response.data?.data ?? response.data) as StoredFileItem
  },
  update: async (fileId: string, fileOrPayload: File | ApiPayload, metadata?: ApiPayload, provider?: string): Promise<StoredFileItem> => {
    let body: FormData | ApiPayload
    if (fileOrPayload instanceof File) {
      const formData = new FormData()
      formData.append('file', fileOrPayload)
      if (metadata && typeof metadata === 'object' && Object.keys(metadata).length > 0) {
        formData.append('metadata', JSON.stringify(metadata))
      }
      body = formData
    } else {
      body = fileOrPayload
    }
    const res = await api.put(`/file-storage/${fileId}`, body, { params: { provider } })
    return (res.data?.data ?? res.data) as StoredFileItem
  },
  delete: async (fileId: string, provider?: string): Promise<void> => {
    const res = await api.delete(`/file-storage/${fileId}`, { params: { provider } })
    return res.data?.data ?? res.data
  },
  batchDelete: async (fileIds: string[], provider?: string): Promise<void> => {
    const res = await api.delete('/file-storage/batch', { data: fileIds, params: { provider } })
    return res.data?.data ?? res.data
  },
}

export default fileStorageApi
