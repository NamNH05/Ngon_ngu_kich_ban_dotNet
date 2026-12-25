import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Button, Drawer, Input, Select, Spin, Tag, Tooltip } from 'antd'
import {
  chatApi,
  type ChatDocumentRef,
  type ChatMessageItem,
  type ChatSessionItem,
} from '../../api/chat.api'
import { useAuthStore } from '../../store/authStore'
import { toast } from '../common/toast'

const STATUS_LABELS: Record<string, string> = {
  DRAFT: 'Dự thảo',
  PENDING_REVIEW: 'Chờ ký nháy',
  SUBMITTED: 'Chờ ký nháy',
  PENDING_SIGN: 'Chờ phê duyệt',
  PENDING_APPROVAL: 'Chờ phê duyệt',
  PENDING_PUBLISH: 'Chờ phát hành',
  APPROVED: 'Chờ phát hành',
  PUBLISHED: 'Đã phát hành',
  REJECTED: 'Từ chối',
  REVOKED: 'Đã thu hồi',
}

export default function ChatWidget() {
  const navigate = useNavigate()
  const user = useAuthStore((s) => s.user)
  const [open, setOpen] = useState(false)
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [loadingHistory, setLoadingHistory] = useState(false)
  const [sessionId, setSessionId] = useState<string | null>(null)
  const [sessions, setSessions] = useState<ChatSessionItem[]>([])
  const [messages, setMessages] = useState<ChatMessageItem[]>([])
  const [suggestions, setSuggestions] = useState<string[]>([])
  const [engine, setEngine] = useState<string | null>(null)
  const bottomRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    void loadInitial()
  }, [open])

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, loading])

  const loadInitial = async () => {
    try {
      const [sug, sess] = await Promise.all([
        chatApi.getSuggestions(),
        chatApi.getSessions(),
      ])
      setSuggestions(sug)
      setSessions(sess)
    } catch {
      // Ignore silent init error; user can still type
    }
  }

  const handleSelectSession = async (id: string) => {
    setSessionId(id)
    setLoadingHistory(true)
    try {
      const msgs = await chatApi.getMessages(id)
      setMessages(msgs)
    } catch {
      toast.error('Không thể tải lịch sử trò chuyện')
    } finally {
      setLoadingHistory(false)
    }
  }

  const handleNewChat = () => {
    setSessionId(null)
    setMessages([])
    setEngine(null)
  }

  const handleSend = async (overrideText?: string) => {
    const text = (overrideText ?? input).trim()
    if (!text || loading) return

    if (!overrideText) setInput('')
    const tempUserMsg: ChatMessageItem = {
      id: `temp-${Date.now()}`,
      role: 'user',
      content: text,
      references: [],
      createdDate: new Date().toISOString(),
    }
    setMessages((prev) => [...prev, tempUserMsg])
    setLoading(true)

    try {
      const res = await chatApi.ask({ sessionId, message: text })
      setSessionId(res.sessionId)
      setEngine(res.engine)
      if (res.suggestions?.length) {
        setSuggestions(res.suggestions)
      }
      const assistantMsg: ChatMessageItem = {
        id: res.messageId,
        role: 'assistant',
        content: res.reply,
        references: res.references ?? [],
        createdDate: new Date().toISOString(),
      }
      setMessages((prev) => [...prev, assistantMsg])
      const updatedSessions = await chatApi.getSessions()
      setSessions(updatedSessions)
    } catch {
      toast.error('Trợ lý AI hiện chưa phản hồi được, vui lòng thử lại.')
    } finally {
      setLoading(false)
    }
  }

  const handleOpenDoc = (doc: ChatDocumentRef) => {
    setOpen(false)
    navigate(`/documents/${doc.id}`)
  }

  return (
    <>
      <Tooltip title="Trợ lý AI eOffice" placement="left">
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Mở Trợ lý AI eOffice"
          className="fixed bottom-6 right-6 z-40 flex items-center gap-2 rounded-full bg-indigo-600 px-4 py-3 text-sm font-medium text-white shadow-lg hover:bg-indigo-700 active:scale-95 transition-all cursor-pointer"
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            className="h-5 w-5"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={2}
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M12 8V4H8" />
            <rect width="16" height="12" x="4" y="8" rx="2" />
            <path d="M2 14h2" />
            <path d="M20 14h2" />
            <path d="M15 13v2" />
            <path d="M9 13v2" />
          </svg>
          <span className="hidden sm:inline">Trợ lý AI</span>
        </button>
      </Tooltip>

      <Drawer
        title={
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="font-semibold text-base">Trợ lý AI eOffice</span>
              {engine && (
                <Tag color={engine === 'ollama' ? 'green' : 'blue'} className="m-0 text-xs">
                  {engine === 'ollama' ? 'Local AI' : 'Tra cứu DB'}
                </Tag>
              )}
            </div>
            <Button size="small" onClick={handleNewChat}>
              + Mới
            </Button>
          </div>
        }
        placement="right"
        width={440}
        open={open}
        onClose={() => setOpen(false)}
        styles={{ body: { display: 'flex', flexDirection: 'column', padding: 12, height: '100%' } }}
      >
        {sessions.length > 0 && (
          <div className="mb-2">
            <Select
              allowClear
              placeholder="Chọn cuộc trò chuyện trước..."
              className="w-full"
              size="small"
              value={sessionId ?? undefined}
              onChange={(val) => {
                if (val) void handleSelectSession(val)
                else handleNewChat()
              }}
              options={sessions.map((s) => ({
                value: s.id,
                label: s.title,
              }))}
            />
          </div>
        )}

        <div className="flex-1 min-h-0 overflow-y-auto space-y-3 pr-1">
          {loadingHistory ? (
            <div className="flex justify-center py-8">
              <Spin />
            </div>
          ) : messages.length === 0 ? (
            <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 text-sm text-slate-600">
              <p className="font-medium text-slate-800 mb-1">
                Xin chào {user?.fullName || user?.displayName || user?.username || 'bạn'}!
              </p>
              <p className="mb-3">
                Tôi là trợ lý nội bộ eOffice. Bạn có thể hỏi về văn bản chờ xử lý, tìm kiếm công văn, hoặc chọn nhanh một câu hỏi gợi ý bên dưới:
              </p>
              <div className="flex flex-wrap gap-2">
                {suggestions.map((q) => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => void handleSend(q)}
                    className="text-left rounded-md border border-indigo-200 bg-white px-2.5 py-1.5 text-xs text-indigo-700 hover:bg-indigo-50 transition-colors cursor-pointer"
                  >
                    {q}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            messages.map((m) => (
              <div
                key={m.id}
                className={`flex flex-col ${m.role === 'user' ? 'items-end' : 'items-start'}`}
              >
                <div
                  className={`max-w-[88%] rounded-lg px-3 py-2 text-sm whitespace-pre-wrap leading-relaxed ${
                    m.role === 'user'
                      ? 'bg-indigo-600 text-white'
                      : 'bg-slate-100 text-slate-800 border border-slate-200'
                  }`}
                >
                  {m.content}
                </div>
                {m.references?.length > 0 && (
                  <div className="mt-1.5 w-full max-w-[92%] space-y-1">
                    {m.references.map((doc) => (
                      <button
                        key={doc.id}
                        type="button"
                        onClick={() => handleOpenDoc(doc)}
                        className="w-full text-left rounded border border-slate-200 bg-white px-2.5 py-1.5 hover:border-indigo-400 hover:bg-indigo-50/40 transition-colors cursor-pointer"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-medium text-indigo-700 truncate">
                            {doc.title}
                          </span>
                          <Tag className="m-0 text-[10px]" color="default">
                            {STATUS_LABELS[doc.status] || doc.status}
                          </Tag>
                        </div>
                        <div className="text-[11px] text-slate-500">
                          {doc.officialNumber || doc.draftCode || `ID #${doc.id}`}
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            ))
          )}

          {loading && (
            <div className="flex items-center gap-2 text-xs text-slate-500 py-1">
              <Spin size="small" />
              <span>Đang tra cứu & xử lý câu trả lời...</span>
            </div>
          )}
          <div ref={bottomRef} />
        </div>

        {messages.length > 0 && suggestions.length > 0 && (
          <div className="pt-2 pb-1 border-t border-slate-100">
            <div className="text-[11px] text-slate-400 mb-1">Câu hỏi gợi ý:</div>
            <div className="flex gap-1.5 overflow-x-auto pb-1">
              {suggestions.slice(0, 4).map((q) => (
                <button
                  key={q}
                  type="button"
                  disabled={loading}
                  onClick={() => void handleSend(q)}
                  className="shrink-0 rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] text-slate-700 hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-700 transition-colors cursor-pointer"
                >
                  {q}
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="pt-2 border-t border-slate-200 flex gap-2 items-end">
          <Input.TextArea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onPressEnter={(e) => {
              if (!e.shiftKey) {
                e.preventDefault()
                void handleSend()
              }
            }}
            placeholder="Hỏi về văn bản, quy trình, việc chờ duyệt..."
            autoSize={{ minRows: 1, maxRows: 4 }}
            disabled={loading}
          />
          <Button
            type="primary"
            loading={loading}
            disabled={!input.trim()}
            onClick={() => void handleSend()}
          >
            Gửi
          </Button>
        </div>
      </Drawer>
    </>
  )
}
