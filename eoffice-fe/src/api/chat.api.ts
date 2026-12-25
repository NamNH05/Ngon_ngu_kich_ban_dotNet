import { api } from './axios'
import type { BaseResponse } from './types'

export interface ChatDocumentRef {
  id: number
  title: string
  officialNumber?: string | null
  draftCode?: string | null
  status: string
}

export interface ChatSessionItem {
  id: string
  title: string
  updatedDate: string
}

export interface ChatMessageItem {
  id: string
  role: 'user' | 'assistant'
  content: string
  references: ChatDocumentRef[]
  createdDate: string
}

export interface ChatAskResponse {
  sessionId: string
  messageId: string
  reply: string
  references: ChatDocumentRef[]
  suggestions: string[]
  engine: 'ollama' | 'local-db' | string
}

export const chatApi = {
  getSuggestions: async (): Promise<string[]> => {
    const res = await api.get<BaseResponse<string[]>>('/chat/suggestions')
    return res.data.data ?? []
  },

  getSessions: async (): Promise<ChatSessionItem[]> => {
    const res = await api.get<BaseResponse<ChatSessionItem[]>>('/chat/sessions')
    return res.data.data ?? []
  },

  getMessages: async (sessionId: string): Promise<ChatMessageItem[]> => {
    const res = await api.get<BaseResponse<ChatMessageItem[]>>(`/chat/sessions/${sessionId}/messages`)
    return res.data.data ?? []
  },

  deleteSession: async (sessionId: string): Promise<void> => {
    await api.delete(`/chat/sessions/${sessionId}`)
  },

  ask: async (payload: { sessionId?: string | null; message: string }): Promise<ChatAskResponse> => {
    const res = await api.post<BaseResponse<ChatAskResponse>>('/chat/ask', payload)
    return res.data.data
  },
}
