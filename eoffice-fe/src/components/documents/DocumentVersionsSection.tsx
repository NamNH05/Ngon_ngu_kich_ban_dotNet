// Component hiển thị lịch sử phiên bản của dự thảo văn bản
interface VersionItem {
  id?: string | number
  versionNumber?: number
  title?: string
  changeSummary?: string
  createdDate?: string
  [key: string]: unknown
}

export interface DocumentVersionsSectionProps {
  versions: VersionItem[]
  onCompare: (verNum?: number) => void
  onRestore: (verNum?: number) => void
}

export default function DocumentVersionsSection({
  versions,
  onCompare,
  onRestore,
}: DocumentVersionsSectionProps) {
  return (
    <div>
      <h2 className="text-ink text-sm font-semibold mb-2">Lịch sử phiên bản</h2>
      {versions.length ? (
        versions.map((version) => (
          <div
            key={version.id ?? version.versionNumber}
            className="border-t border-rule py-2 flex items-center gap-2 text-xs"
          >
            <span className="text-ink flex-1 tabular-nums">
              v{version.versionNumber} · {version.changeSummary ?? 'Cập nhật'}
            </span>
            <span className="text-faint font-mono tabular-nums">{version.createdDate ?? '-'}</span>
            <button
              type="button"
              onClick={() => onCompare(version.versionNumber)}
              className="text-brand hover:underline cursor-pointer"
            >
              So sánh
            </button>
            <button
              type="button"
              onClick={() => onRestore(version.versionNumber)}
              className="text-warn hover:underline cursor-pointer"
            >
              Khôi phục
            </button>
          </div>
        ))
      ) : (
        <p className="text-faint text-xs">Chưa có phiên bản.</p>
      )}
    </div>
  )
}

