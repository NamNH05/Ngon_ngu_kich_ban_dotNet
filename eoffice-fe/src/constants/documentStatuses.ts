export const DOCUMENT_STATUSES = {
  DRAFT: 'DRAFT',
  IN_REVIEW: 'IN_REVIEW',
  INITIAL_SIGNED: 'INITIAL_SIGNED',
  LEADER_REVIEW: 'LEADER_REVIEW',
  PENDING_APPROVAL: 'PENDING_APPROVAL',
  PENDING_SIGN: 'PENDING_SIGN',
  APPROVED: 'APPROVED',
  ISSUED: 'ISSUED',
  PUBLISHED: 'PUBLISHED',
  NEEDS_REVISION: 'NEEDS_REVISION',
  REJECTED: 'REJECTED',
  REVOKED: 'REVOKED',
} as const

export type DocumentStatus = (typeof DOCUMENT_STATUSES)[keyof typeof DOCUMENT_STATUSES]

export const WORKFLOW_ACTIONS = {
  SUBMIT: 'SUBMIT',
  SUBMIT_TO_LEADER: 'SUBMIT_TO_LEADER',
  SUBMIT_TO_CLERK_QUEUE: 'SUBMIT_TO_CLERK_QUEUE',
  REVIEW_APPROVE: 'REVIEW_APPROVE',
  REQUEST_REVISION: 'REQUEST_REVISION',
  INITIAL_SIGN: 'INITIAL_SIGN',
  LEADER_APPROVE: 'LEADER_APPROVE',
  SIGN_AND_PUBLISH: 'SIGN_AND_PUBLISH',
  REJECT: 'REJECT',
  WITHDRAW: 'WITHDRAW',
  REVOKE: 'REVOKE',
} as const

export type WorkflowAction = (typeof WORKFLOW_ACTIONS)[keyof typeof WORKFLOW_ACTIONS]

export type DocumentWorkflowAction =
  | 'edit'
  | 'submit'
  | 'recall'
  | 'delete'
  | 'approve'
  | 'revision'
  | 'reject'
  | 'initialSign'
  | 'assignNumber'
  | 'publish'
  | 'revoke'

export const DOCUMENT_STATUS_LABELS: Record<string, string> = {
  DRAFT: 'Dự thảo',
  IN_REVIEW: 'Đang thẩm định & ký nháy',
  INITIAL_SIGNED: 'Đã ký nháy',
  LEADER_REVIEW: 'Lãnh đạo xem xét',
  PENDING_APPROVAL: 'Chờ lãnh đạo phê duyệt',
  PENDING_SIGN: 'Chờ ký số',
  APPROVED: 'Đã phê duyệt',
  ISSUED: 'Đã cấp số',
  PUBLISHED: 'Đã ban hành',
  NEEDS_REVISION: 'Cần chỉnh sửa',
  REJECTED: 'Từ chối',
  REVOKED: 'Đã thu hồi',
}

export const REVIEW_STATUSES: DocumentStatus[] = [
  'IN_REVIEW',
  'PENDING_APPROVAL',
  'PENDING_SIGN',
]

export const RECALL_STATUSES: DocumentStatus[] = [
  'IN_REVIEW',
  'NEEDS_REVISION',
  'REJECTED',
]

export const SIGN_STATUSES: DocumentStatus[] = ['APPROVED', 'PENDING_SIGN', 'ISSUED']

export function normalizeDocumentStatus(value: unknown): DocumentStatus | undefined {
  const status = String(value ?? '').trim().toUpperCase().replace(/\s+/g, '_')
  if (!status) return undefined

  if (
    status === 'WAITING_APPROVE' ||
    status === 'WAITING_APPROVAL' ||
    status === 'CHO_DUYET' ||
    status === 'CHO_PHE_DUYET' ||
    status === 'PENDING_REVIEW' ||
    status === 'REVIEW' ||
    status === 'SUBMITTED' ||
    status === 'SUBMIT' ||
    status === 'INITIAL_SIGNED' ||
    status === 'INITIAL_SIGN' ||
    status === 'IN_REVIEW'
  ) {
    return 'IN_REVIEW'
  }
  if (
    status === 'PENDING_APPROVE' ||
    status === 'PENDING_APPROVAL' ||
    status === 'LEADER_REVIEW'
  ) {
    return 'PENDING_APPROVAL'
  }
  if (status === 'NEEDS_REVISION' || status === 'NEED_REVISION' || status === 'REVISION') {
    return 'NEEDS_REVISION'
  }
  if (status === 'APPROVED' || status === 'APPROVE') {
    return 'APPROVED'
  }
  if (status === 'PENDING_SIGN') {
    return 'PENDING_SIGN'
  }
  if (status === 'ISSUED') {
    return 'ISSUED'
  }
  if (status === 'PUBLISHED' || status === 'PUBLISH') {
    return 'PUBLISHED'
  }
  if (status === 'REVOKED' || status === 'REVOKE') {
    return 'REVOKED'
  }
  if (status === 'REJECTED' || status === 'REJECT') {
    return 'REJECTED'
  }
  if (status === 'DRAFT') {
    return 'DRAFT'
  }

  return Object.prototype.hasOwnProperty.call(DOCUMENT_STATUS_LABELS, status)
    ? (status as DocumentStatus)
    : undefined
}

export function getDocumentStatus(value: { status?: unknown; statusCd?: unknown }): DocumentStatus {
  return normalizeDocumentStatus(value.statusCd) || normalizeDocumentStatus(value.status) || 'DRAFT'
}

export function getAvailableDocumentActions(status: DocumentStatus, role?: string): DocumentWorkflowAction[] {
  const normalized = normalizeDocumentStatus(status) || 'DRAFT'

  if (role) {
    const r = role.toUpperCase()
    const isAdmin = r === 'ADMIN' || r === 'SYSTEM_ADMIN'
    const isLeader = r === 'LEADER' || isAdmin
    const isReviewer = r === 'REVIEWER' || isLeader
    const isClerk = r === 'CLERK' || isAdmin
    const isUser = r === 'USER' || isAdmin

    switch (normalized) {
      case 'DRAFT':
        return isUser ? ['edit', 'submit', 'delete'] : []
      case 'IN_REVIEW':
        if (isReviewer) return ['initialSign', 'approve', 'revision', 'reject']
        if (isUser) return ['recall']
        return []
      case 'PENDING_APPROVAL':
        return isLeader ? ['approve', 'revision', 'reject'] : []
      case 'PENDING_SIGN':
        return isLeader ? ['publish'] : []
      case 'APPROVED':
        return isClerk || isLeader ? ['assignNumber', 'publish', 'revision'] : []
      case 'ISSUED':
        return isClerk || isLeader ? ['publish', 'revision'] : []
      case 'PUBLISHED':
        return isLeader ? ['revoke'] : []
      case 'NEEDS_REVISION':
        return isUser ? ['edit', 'submit', 'recall'] : []
      case 'REJECTED':
        return isUser ? ['submit', 'recall'] : []
      case 'REVOKED':
        return []
      default:
        return []
    }
  }

  switch (normalized) {
    case 'DRAFT':
      return ['edit', 'submit', 'delete']
    case 'NEEDS_REVISION':
      return ['edit', 'submit', 'recall']
    case 'REJECTED':
      return ['submit', 'recall']
    case 'REVOKED':
      return []
    case 'IN_REVIEW':
    case 'INITIAL_SIGNED':
      return ['recall', 'initialSign', 'approve', 'revision', 'reject']
    case 'PENDING_APPROVAL':
    case 'LEADER_REVIEW':
      return ['approve', 'revision', 'reject']
    case 'PENDING_SIGN':
      return ['publish']
    case 'APPROVED':
      return ['assignNumber', 'publish', 'revision']
    case 'ISSUED':
      return ['publish', 'revision']
    case 'PUBLISHED':
      return ['revoke']
    default:
      return []
  }
}

