// Component lưới thẻ hiển thị kết quả tra cứu văn bản
import { Link } from 'react-router-dom'
import type { FlatOrgNodeOption } from '../../utils/orgNodes'
import { deriveDocumentDisplayInfo } from '../../utils/documentDisplay'
import type { SearchDocItem, StatusOption } from './TraCuuResultsTable'
import StatusBadge, { type StatusBadgeVariant } from '../common/StatusBadge'

export interface TraCuuResultsGridProps {
  documents: SearchDocItem[]
  docTypes: { itemCd: string; nameVn: string }[]
  orgNodes: FlatOrgNodeOption[]
  statusOptions: StatusOption[]
  onDownload: (doc: SearchDocItem) => void
}

// Ánh xạ mã trạng thái sang 4 nhóm màu ngữ nghĩa của StatusBadge
function getStatusBadgeVariant(code: string): StatusBadgeVariant {
  if (code === 'PUBLISHED' || code === 'ISSUED' || code === 'APPROVED') return 'ok'
  if (code === 'PENDING_SIGN' || code === 'PENDING_APPROVAL' || code === 'NEEDS_REVISION') return 'warn'
  if (code === 'REJECTED' || code === 'REVOKED') return 'bad'
  if (code === 'IN_REVIEW') return 'accent'
  return 'neutral'
}

export default function TraCuuResultsGrid({
  documents,
  docTypes,
  orgNodes,
  statusOptions,
  onDownload,
}: TraCuuResultsGridProps) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
      {documents.map((doc) => {
        const { currentStatus: currentSt, typeName, orgName, signerName, displayDate, statusOption } =
          deriveDocumentDisplayInfo(doc, docTypes, orgNodes, statusOptions)
        const isPublished = currentSt === 'PUBLISHED'
        const displayNum = doc.officialNumber || doc.draftCode || `#${doc.id}`

        return (
          <div
            key={doc.id}
            className="bg-canvas border border-rule rounded-sm p-4 space-y-3 hover:border-brand transition-colors flex flex-col justify-between"
          >
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono tabular-nums font-semibold text-xs text-brand bg-brand/5 border border-brand/30 px-2 py-0.5 rounded-sm">
                  {displayNum}
                </span>
                <StatusBadge variant={getStatusBadgeVariant(statusOption.code)}>
                  {statusOption.label}
                </StatusBadge>
              </div>

              <Link
                to={`/documents/${doc.id}`}
                className="font-semibold text-ink text-sm hover:text-brand line-clamp-2 block leading-snug"
              >
                {doc.title}
              </Link>

              {doc.summary && (
                <p className="text-dim text-xs line-clamp-2 leading-relaxed">{doc.summary}</p>
              )}

              <div className="grid grid-cols-2 gap-2 pt-2 border-t border-rule text-[11px] text-dim">
                <div>
                  <span className="text-faint text-[10px] block">Loại văn bản:</span>
                  <span className="font-medium text-ink truncate block">{typeName}</span>
                </div>
                <div>
                  <span className="text-faint text-[10px] block">Ngày ban hành:</span>
                  <span className="font-mono tabular-nums text-ink block">{displayDate}</span>
                </div>
                <div>
                  <span className="text-faint text-[10px] block">Người ký:</span>
                  <span className="text-ink truncate block">{signerName}</span>
                </div>
                <div>
                  <span className="text-faint text-[10px] block">Đơn vị:</span>
                  <span className="text-ink truncate block">{orgName}</span>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between pt-3 border-t border-rule text-xs gap-2">
              <Link
                to={`/documents/${doc.id}/workflow-actions`}
                className="text-dim hover:text-ink text-[11px]"
              >
                Tiến trình luồng
              </Link>
              <div className="flex items-center gap-2">
                {isPublished && (
                  <button
                    type="button"
                    onClick={() => onDownload(doc)}
                    className="px-2.5 py-1 bg-ok/5 text-ok border border-ok/30 rounded-sm text-xs font-medium hover:bg-ok/10 cursor-pointer"
                  >
                    Tải PDF
                  </button>
                )}
                <Link
                  to={`/documents/${doc.id}`}
                  className="px-3 py-1 bg-brand text-white rounded-sm text-xs font-medium hover:bg-brand-dim"
                >
                  Chi tiết
                </Link>
              </div>
            </div>
          </div>
        )
      })}
    </div>
  )
}

