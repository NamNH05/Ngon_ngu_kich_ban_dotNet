// Modal tạo mới hoặc chỉnh sửa dự thảo văn bản cá nhân
import React from 'react'
import type { FlatOrgNodeOption } from '../../utils/orgNodes'
import AlertBanner from '../common/AlertBanner'

export interface RevisionNoticeInfo {
  comment: string
  actor: string
  time: string
  leadershipInstruction?: string
}

export interface DocTypeOption {
  id?: number | string
  itemCd?: string
  code?: string
  nameVn?: string
  name?: string
}

export interface CreateEditDraftModalProps {
  isOpen: boolean
  editingId: string | number | null
  title: string
  setTitle: (val: string) => void
  summary: string
  setSummary: (val: string) => void
  content: string
  setContent: (val: string) => void
  documentTypeId: string | number
  handleSelectDocType: (val: string | number) => void
  issuingOrgNodeId: string | number
  setIssuingOrgNodeId: (val: string | number) => void
  urgencyLevel: string
  setUrgencyLevel: (val: string) => void
  securityLevel: string
  setSecurityLevel: (val: string) => void
  selectedFile: File | null
  setSelectedFile: (file: File | null) => void
  docTypes: DocTypeOption[]
  orgNodes: FlatOrgNodeOption[]
  revisionNotice: RevisionNoticeInfo | null
  error: string
  setError: (err: string) => void
  saving: boolean
  onClose: () => void
  onSubmit: (e: React.FormEvent) => void
}

export default function CreateEditDraftModal({
  isOpen,
  editingId,
  title,
  setTitle,
  summary,
  setSummary,
  content,
  setContent,
  documentTypeId,
  handleSelectDocType,
  issuingOrgNodeId,
  setIssuingOrgNodeId,
  urgencyLevel,
  setUrgencyLevel,
  securityLevel,
  setSecurityLevel,
  selectedFile,
  setSelectedFile,
  docTypes,
  orgNodes,
  revisionNotice,
  error,
  setError,
  saving,
  onClose,
  onSubmit,
}: CreateEditDraftModalProps) {
  if (!isOpen) return null

  return (
    <div className="fixed inset-0 bg-ink/50 flex items-center justify-center z-50 p-4">
      <div className="bg-canvas border border-rule rounded-sm w-full max-w-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-rule shrink-0">
          <div className="flex items-center gap-2">
            <span
              className={`px-2 py-0.5 rounded-sm border text-[10px] font-bold font-mono ${
                editingId ? 'text-brand bg-brand/5 border-brand/30' : 'text-ok bg-ok/5 border-ok/30'
              }`}
            >
              {editingId ? 'CHỈNH SỬA' : 'TẠO MỚI'}
            </span>
            <h3 className="font-display font-semibold text-ink text-sm">
              {editingId ? 'Chỉnh sửa dự thảo văn bản' : 'Tạo dự thảo văn bản mới'}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng cửa sổ"
            className="text-faint hover:text-ink p-1 cursor-pointer text-xs font-medium"
          >
            Đóng
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={onSubmit} className="flex flex-col flex-1 overflow-hidden">
          <div className="p-6 space-y-4 overflow-y-auto text-xs">
            {error && (
              <AlertBanner variant="bad">{error}</AlertBanner>
            )}

            {/* Banner thông báo yêu cầu chỉnh sửa nếu có */}
            {revisionNotice && (
              <AlertBanner
                variant="warn"
                title={`Nội dung yêu cầu chỉnh sửa từ ${revisionNotice.actor}${revisionNotice.time ? ` · ${new Date(revisionNotice.time).toLocaleString('vi-VN')}` : ''}`}
              >
                <div className="space-y-1.5 mt-1">
                  <p className="text-xs text-ink bg-canvas p-2 rounded-sm border border-rule whitespace-pre-wrap">
                    {revisionNotice.comment}
                  </p>
                  {revisionNotice.leadershipInstruction && (
                    <div className="text-xs text-ink">
                      <span className="font-semibold text-warn">Ý kiến chỉ đạo: </span>
                      <span>{revisionNotice.leadershipInstruction}</span>
                    </div>
                  )}
                  <p className="text-[11px] text-dim">
                    Lưu ý: Sau khi lưu nội dung, bạn hãy mở chi tiết hồ sơ để tải lên tệp PDF sửa đổi mới trước khi gửi duyệt lại.
                  </p>
                </div>
              </AlertBanner>
            )}

            <div>
              <label
                htmlFor="draft-title"
                className="block text-dim text-[11px] font-medium mb-1.5"
              >
                Tiêu đề dự thảo <span className="text-bad">*</span>
              </label>
              <input
                id="draft-title"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Nhập tiêu đề dự thảo (ví dụ: Quyết định ban hành quy chế đào tạo...)"
                className="w-full bg-canvas border border-rule rounded-sm px-3.5 py-2 text-xs text-ink focus:border-brand"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="draft-type"
                  className="block text-dim text-[11px] font-medium mb-1.5"
                >
                  Loại văn bản <span className="text-bad">*</span>
                </label>
                <select
                  id="draft-type"
                  value={documentTypeId}
                  onChange={(e) => handleSelectDocType(e.target.value)}
                  className="w-full bg-canvas border border-rule rounded-sm px-3 py-2 text-xs text-ink focus:border-brand"
                >
                  {docTypes.map((dt) => (
                    <option key={dt.id || dt.itemCd || dt.code} value={dt.id}>
                      {dt.nameVn || dt.name} ({dt.itemCd || dt.code})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="draft-org"
                  className="block text-dim text-[11px] font-medium mb-1.5"
                >
                  Đơn vị soạn thảo / Ban hành <span className="text-bad">*</span>
                </label>
                <select
                  id="draft-org"
                  value={issuingOrgNodeId}
                  onChange={(e) => setIssuingOrgNodeId(e.target.value)}
                  className="w-full bg-canvas border border-rule rounded-sm px-3 py-2 text-xs text-ink focus:border-brand"
                >
                  {orgNodes.map((org) => (
                    <option key={org.id} value={org.id}>
                      {org.displayName || `${org.prefix || ''}${org.nameVn} (${org.code})`}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="draft-urgency"
                  className="block text-dim text-[11px] font-medium mb-1.5"
                >
                  Độ khẩn
                </label>
                <select
                  id="draft-urgency"
                  value={urgencyLevel}
                  onChange={(e) => setUrgencyLevel(e.target.value)}
                  className="w-full bg-canvas border border-rule rounded-sm px-3 py-2 text-xs text-ink focus:border-brand"
                >
                  <option value="NORMAL">Bình thường</option>
                  <option value="URGENT">Khẩn</option>
                  <option value="TOP_URGENT">Thượng khẩn / Hỏa tốc</option>
                </select>
              </div>

              <div>
                <label
                  htmlFor="draft-security"
                  className="block text-dim text-[11px] font-medium mb-1.5"
                >
                  Độ mật
                </label>
                <select
                  id="draft-security"
                  value={securityLevel}
                  onChange={(e) => setSecurityLevel(e.target.value)}
                  className="w-full bg-canvas border border-rule rounded-sm px-3 py-2 text-xs text-ink focus:border-brand"
                >
                  <option value="NORMAL">Thường</option>
                  <option value="CONFIDENTIAL">Mật</option>
                  <option value="SECRET">Tuyệt mật</option>
                </select>
              </div>
            </div>

            <div>
              <label
                htmlFor="draft-summary"
                className="block text-dim text-[11px] font-medium mb-1.5"
              >
                Trích yếu nội dung <span className="text-warn text-[11px] font-normal">(bắt buộc khi gửi trình duyệt)</span>
              </label>
              <textarea
                id="draft-summary"
                value={summary}
                onChange={(e) => setSummary(e.target.value)}
                placeholder="Tóm tắt ngắn gọn nội dung văn bản (bắt buộc khi gửi trình duyệt)..."
                rows={2}
                className="w-full bg-canvas border border-rule rounded-sm px-3 py-2 text-xs text-ink focus:border-brand"
              />
            </div>

            <div>
              <label
                htmlFor="draft-content"
                className="block text-dim text-[11px] font-medium mb-1.5"
              >
                Nội dung chi tiết dự thảo
              </label>
              <textarea
                id="draft-content"
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder="Soạn thảo hoặc dán nội dung chi tiết của văn bản (tùy chọn nếu đã đính kèm tệp)..."
                rows={2}
                className="w-full bg-canvas border border-rule rounded-sm px-3 py-2 text-xs text-ink focus:border-brand font-mono text-[11px] resize-y"
              />
            </div>

            <div>
              <span className="block text-dim text-[11px] font-medium mb-1.5">
                Tệp đính kèm văn bản chính (PDF / DOCX)
              </span>
              <div className="border border-dashed border-rule hover:border-brand rounded-sm p-3 bg-surface transition-colors">
                {selectedFile ? (
                  <div className="flex items-center justify-between gap-3 bg-canvas border border-rule rounded-sm p-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="text-brand font-bold text-xs font-mono px-2 py-0.5 bg-brand/5 border border-brand/30 rounded-sm">
                        {(selectedFile.name.split('.').pop() || 'FILE').toUpperCase()}
                      </span>
                      <div className="min-w-0">
                        <p className="text-ink font-medium text-xs truncate">{selectedFile.name}</p>
                        <p className="text-faint text-[11px] tabular-nums">{(selectedFile.size / 1024).toFixed(1)} KB</p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setSelectedFile(null)}
                      className="text-bad hover:underline text-xs px-2 py-1 cursor-pointer font-medium"
                    >
                      Gỡ bỏ
                    </button>
                  </div>
                ) : (
                  <label className="flex flex-col items-center justify-center gap-1 cursor-pointer py-1.5">
                    <svg className="w-5 h-5 text-faint" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={1.5}
                        d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12"
                      />
                    </svg>
                    <span className="text-xs text-ink font-medium">
                      Chọn tệp tải lên <span className="text-dim font-normal">hoặc kéo thả vào đây</span>
                    </span>
                    <span className="text-[11px] text-faint">Định dạng hỗ trợ: PDF, DOCX (Tối đa 25MB)</span>
                    <input
                      type="file"
                      accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0]
                        if (file) {
                          if (file.size > 25 * 1024 * 1024) {
                            setError('Kích thước tệp vượt quá giới hạn cho phép (25MB).')
                            return
                          }
                          setSelectedFile(file)
                          setError('')
                        }
                      }}
                    />
                  </label>
                )}
              </div>
              <p className="text-[11px] text-dim mt-1.5">
                Đính kèm tệp PDF chính ngay tại đây giúp hồ sơ hoàn chỉnh, đủ điều kiện trình duyệt và ký số/ký nháy mà không bị báo lỗi thiếu hồ sơ.
              </p>
            </div>
          </div>

          {/* Footer Actions */}
          <div className="flex gap-2 justify-end px-6 py-3.5 border-t border-rule bg-surface shrink-0">
            <button
              type="button"
              onClick={onClose}
              className="bg-canvas border border-rule text-dim hover:text-ink text-xs px-4 py-2 rounded-sm cursor-pointer transition-colors"
            >
              Hủy
            </button>
            <button
              disabled={saving}
              type="submit"
              className="bg-brand hover:bg-brand-dim text-white text-xs px-5 py-2 rounded-sm cursor-pointer disabled:opacity-50 font-medium transition-colors"
            >
              {saving ? 'Đang lưu...' : editingId ? 'Cập nhật dự thảo' : 'Lưu dự thảo'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

