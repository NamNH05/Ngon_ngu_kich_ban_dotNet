import { DEFAULT_ISSUING_ORG_NAME } from '../constants/app'
import { DOCUMENT_STATUS_LABELS, getDocumentStatus } from '../constants/documentStatuses'
import type { FlatOrgNodeOption } from './orgNodes'

export interface DocumentDisplaySource {
  id?: string | number
  title?: string
  status?: string
  type?: string
  documentTypeCd?: string
  documentTypeName?: string
  issuingOrgId?: number | string
  issuingOrgNodeId?: number | string
  issuingOrgName?: string
  issuingOrgNodeName?: string
  signer?: string
  signerUsername?: string
  creatorFullName?: string
  author?: string
  issueDate?: string
  createdDate?: string
  [key: string]: unknown
}

export interface StatusOption {
  code: string
  label: string
  badgeClass: string
}

export interface DerivedDocumentDisplayInfo {
  currentStatus: string
  typeName: string
  orgName: string
  signerName: string
  displayDate: string
  statusOption: StatusOption
}

export function deriveDocumentDisplayInfo(
  doc: DocumentDisplaySource,
  docTypes: { itemCd?: string; nameVn?: string; name?: string }[],
  orgNodes: FlatOrgNodeOption[],
  allStatusOptions: StatusOption[] = []
): DerivedDocumentDisplayInfo {
  const currentStatus = getDocumentStatus(doc)

  const typeName =
    doc.documentTypeName ||
    docTypes.find((d) => d.itemCd === doc.documentTypeCd)?.nameVn ||
    doc.type ||
    'Văn bản'

  const orgName =
    doc.issuingOrgName ||
    doc.issuingOrgNodeName ||
    orgNodes.find((o) => Number(o.id) === Number(doc.issuingOrgId || doc.issuingOrgNodeId))?.nameVn ||
    DEFAULT_ISSUING_ORG_NAME

  const signerName = doc.signer || doc.signerUsername || doc.creatorFullName || doc.author || '—'

  const dateValue = doc.issueDate || doc.createdDate
  const displayDate = dateValue ? new Date(dateValue).toLocaleDateString('vi-VN') : '—'

  const matchedStatus = allStatusOptions.find((s) => s.code === currentStatus)
  const statusOption: StatusOption = matchedStatus || {
    code: currentStatus,
    label: DOCUMENT_STATUS_LABELS[currentStatus] || currentStatus,
    badgeClass: 'bg-surface text-ink',
  }

  return {
    currentStatus,
    typeName,
    orgName,
    signerName,
    displayDate,
    statusOption,
  }
}

