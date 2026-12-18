// Tab thông tin hồ sơ và lịch sử phiên bản trong ngăn kéo chi tiết
export interface VersionItem {
  id?: string | number
  versionNumber?: number
  changeSummary?: string
  createdDate?: string
  [key: string]: unknown
}

export interface Approver {
  id?: string | number
  username?: string
  fullName?: string
  name?: string
  role?: string
  [key: string]: unknown
}

export interface DrawerInfoTabProps {
  document: Record<string, unknown> | null
  integrity: { valid?: boolean; verified?: boolean; hash?: string } | null
  approvers: Approver[]
  versions: VersionItem[]
  isPublicDoc?: boolean
  onCompare: (versionNumber?: number) => void
  onRestore: (versionNumber?: number) => void
}

export default function DrawerInfoTab({
  document,
  integrity,
  approvers,
  versions,
  isPublicDoc = false,
  onCompare,
  onRestore,
}: DrawerInfoTabProps) {
  return (
    <div className="space-y-4 text-xs">
      {/* Trích yếu */}
      <div className="p-4 bg-surface border border-rule rounded-sm space-y-1.5">
        <h3 className="text-dim text-[11px] font-semibold">Trích yếu nội dung:</h3>
        <p className="text-ink text-xs leading-relaxed">
          {(document?.summary as string) || 'Chưa có trích yếu tóm tắt.'}
        </p>
      </div>

      {/* Lưới thuộc tính */}
      <div className="grid grid-cols-2 gap-2.5">
        {[
          ['Loại văn bản', (document?.documentTypeName as string) || (document?.type as string)],
          ['Đơn vị ban hành', (document?.issuingOrgNodeName as string) || (document?.unit as string)],
          ['Người tạo / Tác giả', (document?.creatorFullName as string) || (document?.author as string)],
          ['Phiên bản hiện tại', `v${(document?.currentVersion as number) || 1}`],
          ['Độ khẩn', (document?.urgencyLevelName as string) || (document?.urgencyLevel as string) || 'Bình thường'],
          ['Độ mật', (document?.securityLevelName as string) || (document?.securityLevel as string) || 'Bình thường'],
        ].map(([label, val]) => (
          <div key={label} className="p-3 bg-surface border border-rule rounded-sm space-y-0.5">
            <span className="text-faint text-[11px] block">{label}</span>
            <span className="text-ink font-medium block truncate tabular-nums">{val ?? '—'}</span>
          </div>
        ))}
      </div>

      {/* Toàn vẹn số */}
      <div className="p-3.5 bg-surface border border-rule rounded-sm flex items-center justify-between">
        <div>
          <span className="text-faint text-[11px] block">Toàn vẹn văn bản (SHA-256)</span>
          <span className={`text-xs font-semibold ${integrity?.valid || integrity?.verified ? 'text-ok' : 'text-warn'}`}>
            {integrity?.valid || integrity?.verified ? 'Đã xác minh hợp lệ (SHA-256)' : 'Chưa xác minh hợp lệ'}
          </span>
        </div>
        {integrity?.hash && (
          <span className="font-mono tabular-nums text-[11px] text-faint max-w-xs truncate" title={integrity.hash}>
            {integrity.hash.slice(0, 16)}...
          </span>
        )}
      </div>

      {/* Người có thể xử lý */}
      {!isPublicDoc && (
        <div className="p-4 bg-surface border border-rule rounded-sm space-y-2">
          <h3 className="text-ink font-semibold text-xs">Người có quyền xử lý văn bản:</h3>
          {approvers.length > 0 ? (
            <div className="space-y-1">
              {approvers.map((app, idx) => (
                <div key={app.id ?? idx} className="text-xs text-dim flex items-center justify-between border-t border-rule pt-1.5">
                  <span className="text-ink font-medium">{app.fullName || app.username || app.name}</span>
                  <span className="text-faint font-mono text-[11px]">{app.role || 'Cán bộ'}</span>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-faint text-xs">Chưa có danh sách người xử lý.</p>
          )}
        </div>
      )}

      {/* Lịch sử phiên bản */}
      {!isPublicDoc && (
        <div className="p-4 bg-surface border border-rule rounded-sm space-y-2.5">
          <h3 className="text-ink font-semibold text-xs">Lịch sử các phiên bản:</h3>
          {versions.length > 0 ? (
            <div className="space-y-1.5">
              {versions.map((ver) => (
                <div
                  key={ver.id ?? ver.versionNumber}
                  className="border-t border-rule pt-2 flex items-center justify-between gap-2 text-xs"
                >
                  <div className="min-w-0">
                    <span className="font-semibold text-ink tabular-nums">v{ver.versionNumber}</span>
                    <span className="text-dim ml-2 truncate">{ver.changeSummary || 'Cập nhật phiên bản'}</span>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => onCompare(ver.versionNumber)}
                      className="text-brand hover:underline cursor-pointer text-[11px]"
                    >
                      So sánh
                    </button>
                    <button
                      type="button"
                      onClick={() => onRestore(ver.versionNumber)}
                      className="text-warn hover:underline cursor-pointer text-[11px]"
                    >
                      Khôi phục
                    </button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-faint text-xs">Chưa có phiên bản nào được ghi nhận.</p>
          )}
        </div>
      )}
    </div>
  )
}

