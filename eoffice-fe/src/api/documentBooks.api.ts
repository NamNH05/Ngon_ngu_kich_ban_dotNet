import { api } from './axios'
import type {
  ApiPayload,
  ApiQuery,
  AssignDocumentNumberRequest,
  AssignDocumentNumberResponse,
  BaseResponse,
  CreateDocumentBookRequest,
  DocumentBookResponse,
  DocumentResponse,
  PageResponse,
  UpdateDocumentBookRequest,
} from './types'

export const documentBooksApi = {
  list: async (params?: ApiQuery): Promise<PageResponse<DocumentBookResponse>> => {
    const p: ApiQuery = params ? { ...params } : {}
    // Backend /document-books là 1-based (page >= 1) theo BaseFilterRequest
    p.page = Math.max(1, Number(p.page || 1))
    const res = await api.get<BaseResponse<PageResponse<DocumentBookResponse>>>('/document-books', { params: p })
    return (res.data?.data ?? res.data) as PageResponse<DocumentBookResponse>
  },

  getById: async (id: number | string): Promise<DocumentBookResponse> => {
    const res = await api.get<BaseResponse<DocumentBookResponse>>(`/document-books/${id}`)
    return (res.data?.data ?? res.data) as DocumentBookResponse
  },

  create: async (payload: CreateDocumentBookRequest | ApiPayload): Promise<DocumentBookResponse> => {
    const cleanPayload: Record<string, unknown> = {
      bookCode: String(payload.bookCode || '').trim().toUpperCase(),
      bookName: String(payload.bookName || '').trim(),
      year: Number(payload.year || new Date().getFullYear()),
      bookLevel: Number(payload.bookLevel || 1),
      documentTypeId: Number(payload.documentTypeId),
      orgNodeId: Number(payload.orgNodeId),
      numberPattern: String(payload.numberPattern || '').trim(),
    }
    const res = await api.post<BaseResponse<DocumentBookResponse>>('/document-books', cleanPayload)
    return (res.data?.data ?? res.data) as DocumentBookResponse
  },

  assignNumber: async (payload: AssignDocumentNumberRequest | ApiPayload): Promise<AssignDocumentNumberResponse> => {
    const cleanPayload: Record<string, unknown> = {
      bookId: Number(payload.bookId),
      effectiveDate: payload.effectiveDate ? String(payload.effectiveDate).slice(0, 10) : new Date().toISOString().slice(0, 10),
    }
    if (payload.documentId) {
      cleanPayload.documentId = Number(payload.documentId)
    }
    const res = await api.post<BaseResponse<AssignDocumentNumberResponse>>('/document-books/assign-number', cleanPayload)
    return (res.data?.data ?? res.data) as AssignDocumentNumberResponse
  },

  getAssignedDocumentsByBookId: async (bookId: number | string, params?: ApiQuery): Promise<PageResponse<DocumentResponse>> => {
    const p: ApiQuery = params ? { ...params } : {}
    // Backend /document-books/{id}/assigned-documents là 0-based (page >= 0) theo DocumentBookController
    if (p.page !== undefined && Number(p.page) >= 1) {
      p.page = Math.max(0, Number(p.page) - 1)
    } else if (p.page === undefined) {
      p.page = 0
    }
    const res = await api.get<BaseResponse<PageResponse<DocumentResponse>>>(`/document-books/${bookId}/assigned-documents`, { params: p })
    return (res.data?.data ?? res.data) as PageResponse<DocumentResponse>
  },

  update: async (id: number | string, payload: UpdateDocumentBookRequest | ApiPayload): Promise<DocumentBookResponse> => {
    const cleanPayload: Record<string, unknown> = {}
    if (payload.bookName) cleanPayload.bookName = String(payload.bookName).trim()
    if (payload.numberPattern) cleanPayload.numberPattern = String(payload.numberPattern).trim()
    const res = await api.put<BaseResponse<DocumentBookResponse>>(`/document-books/${id}`, cleanPayload)
    return (res.data?.data ?? res.data) as DocumentBookResponse
  },

  reopen: async (id: number | string): Promise<void> => {
    await api.put<BaseResponse<void>>(`/document-books/${id}/reopen`)
  },

  close: async (id: number | string): Promise<void> => {
    await api.put<BaseResponse<void>>(`/document-books/${id}/close`)
  },

  delete: async (id: number | string): Promise<void> => {
    await api.delete<BaseResponse<void>>(`/document-books/${id}`)
  },
}

export default documentBooksApi
