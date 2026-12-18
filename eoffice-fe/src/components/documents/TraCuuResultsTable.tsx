// Component bảng hiển thị kết quả tra cứu văn bản với mật độ thoáng và số liệu tabular-nums
import { Link } from 'react-router-dom'
import type { DocumentItem } from '../../api/types'
import type { FlatOrgNodeOption } from '../../utils/orgNodes'
import { deriveDocumentDisplayInfo } from '../../utils/documentDisplay'
import StatusBadge, { type StatusBadgeVariant } from '../common/StatusBadge'

export interface SearchDocItem extends Omit<DocumentItem, 'securityLevel' | 'urgencyLevel'> {
  officialNumber?: string
  draftCode?: string
  issueDate?: string
  effectiveDate?: string
  createdDate?: string
  updatedDate?: string
  issuingOrgId?: number | string
  issuingOrgNodeId?: number
  issuingOrgName?: string
  issuingOrgNodeName?: string
  creatorFullName?: string
  creatorUsername?: string
  author?: string
  signer?: string
  signerUsername?: string
  securityLevel?: string
  securityLevelCd?: string
  urgencyLevel?: string
  urgencyLevelCd?: string
  officialHash?: string
  bookId?: number | string
  bookName?: string
  currentVersion?: number
  documentTypeName?: string
  [key: string]: unknown
}

export interface StatusOption {
  code: string
  label: string
  badgeClass: string
}

export interface TraCuuResultsTableProps {
  documents: SearchDocItem[]
  docTypes: { itemCd: string; nameVn: string }[]
  orgNodes: FlatOrgNodeOption[]
  statusOptions: StatusOption[]
  onCopy: (text: string, label: string) => void
  onDownload: (doc: SearchDocItem) => void
  onVerifyIntegrity: (doc: SearchDocItem) => void
}

// Ánh xạ mã trạng thái sang 4 nhóm màu ngữ nghĩa của StatusBadge
function getStatusBadgeVariant(code: string): StatusBadgeVariant {
  if (code === 'PUBLISHED' || code === 'ISSUED' || code === 'APPROVED') return 'ok'
  if (code === 'PENDING_SIGN' || code === 'PENDING_APPROVAL' || code === 'NEEDS_REVISION') return 'warn'
  if (code === 'REJECTED' || code === 'REVOKED') return 'bad'
  if (code === 'IN_REVIEW') return 'accent'
  return 'neutral'
}

export default function TraCuuResultsTable({
  documents,
  docTypes,
  orgNodes,
  statusOptions,
  onCopy,
  onDownload,
  onVerifyIntegrity,
}: TraCuuResultsTableProps) {
  return (
    <div className="bg-canvas border border-rule rounded-sm overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-xs text-left min-w-[1000px]">
          <thead className="bg-surface border-b border-rule text-xs text-dim font-semibold">
            <tr>
              <th className="px-4 py-3.5">Số hiệu / Mã</th>
              <th className="px-4 py-3.5">Trích yếu nội dung</th>
              <th className="px-4 py-3.5">Loại văn bản</th>
              <th className="px-4 py-3.5">Đơn vị &amp; Người ký</th>
              <th className="px-4 py-3.5">Ngày ban hành / Ngày tạo</th>
              <th className="px-4 py-3.5">Trạng thái</th>
              <th className="px-4 py-3.5 text-right">Thao tác</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-rule">
            {documents.map((doc) => {
              const { currentStatus: currentSt, typeName, orgName, signerName, displayDate, statusOption } =
                deriveDocumentDisplayInfo(doc, docTypes, orgNodes, statusOptions)
              const isPublished = currentSt === 'PUBLISHED'
              const displayNum = doc.officialNumber || doc.draftCode || `#${doc.id}`

              return (
                <tr key={doc.id} className="hover:bg-surface transition-colors">
                  {/* Số hiệu / Mã */}
                  <td className="px-4 py-3.5">
                    <div className="space-y-1">
                      <Link
                        to={`/documents/${doc.id}`}
                        className="font-mono tabular-nums font-semibold text-brand hover:underline block"
                      >
                        {displayNum}
                      </Link>
                      {doc.officialNumber && (
                        <button
                          type="button"
                          onClick={() => onCopy(doc.officialNumber!, 'Số hiệu')}
                          className="text-[11px] text-faint hover:text-ink cursor-pointer flex items-center gap-1"
                          title="Sao chép số hiệu"
                        >
                          Sao chép
                        </button>
                      )}
                    </div>
                  </td>

                  {/* Trích yếu */}
                  <td className="px-4 py-3.5 max-w-sm">
                    <Link
                      to={`/documents/${doc.id}`}
                      className="font-medium text-ink hover:text-brand transition-colors block line-clamp-2"
                    >
                      {doc.title}
                    </Link>
                    {doc.summary && (
                      <p className="text-dim text-[11px] line-clamp-1 mt-0.5">{doc.summary}</p>
                    )}
                    <div className="flex items-center gap-2 mt-1">
                      {doc.securityLevel && doc.securityLevel !== 'NORMAL' && (
                        <span className="text-[11px] px-1.5 py-0.5 rounded-sm font-medium bg-bad/5 text-bad border border-bad/30">
                          {doc.securityLevel === 'SECRET' ? 'Tuyệt mật' : 'Mật'}
                        </span>
                      )}
                      {doc.urgencyLevel && doc.urgencyLevel !== 'NORMAL' && (
                        <span className="text-[11px] px-1.5 py-0.5 rounded-sm font-medium bg-warn/5 text-warn border border-warn/30">
                          {doc.urgencyLevel === 'TOP_URGENT' ? 'Hỏa tốc' : 'Khẩn'}
                        </span>
                      )}
                    </div>
                  </td>

                  {/* Loại văn bản */}
                  <td className="px-4 py-3.5 text-dim">
                    <span className="text-[11px] font-medium bg-surface border border-rule px-2 py-0.5 rounded-sm">
                      {typeName}
                    </span>
                  </td>

                  {/* Đơn vị & Người ký */}
                  <td className="px-4 py-3.5 text-dim">
                    <div className="text-ink font-medium truncate max-w-[180px]">{signerName}</div>
                    <div className="text-[11px] text-faint truncate max-w-[180px]">{orgName}</div>
                  </td>

                  {/* Ngày ban hành */}
                  <td className="px-4 py-3.5 text-dim font-mono tabular-nums text-xs">{displayDate}</td>

                  {/* Trạng thái */}
                  <td className="px-4 py-3.5">
                    <StatusBadge variant={getStatusBadgeVariant(statusOption.code)}>
                      {statusOption.label}
                    </StatusBadge>
                  </td>

                  {/* Thao tác */}
                  <td className="px-4 py-3.5 text-right">
                    <div className="flex items-center justify-end gap-2 flex-wrap">
                      <Link
                        to={`/documents/${doc.id}`}
                        className="text-brand hover:underline font-medium text-xs"
                      >
                        Hồ sơ
                      </Link>

                      <span className="text-rule">|</span>

                      <Link
                        to={`/documents/${doc.id}/workflow-actions`}
                        className="text-dim hover:text-ink text-xs"
                        title="Tiến trình luồng duyệt & Bút phê"
                      >
                        Tiến trình
                      </Link>

                      {isPublished && (
                        <>
                          <span className="text-rule">|</span>
                          <button
                            type="button"
                            onClick={() => onDownload(doc)}
                            className="text-ok hover:underline font-medium text-xs cursor-pointer"
                            title="Tải tệp PDF chính thức đã ban hành"
                          >
                            Tải PDF
                          </button>
                          <span className="text-rule">|</span>
                          <button
                            type="button"
                            onClick={() => onVerifyIntegrity(doc)}
                            className="text-brand hover:underline font-medium text-xs cursor-pointer"
                            title="Kiểm tra chữ ký số SHA-256"
                          >
                            Xác minh
                          </button>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </div>
  )
}

