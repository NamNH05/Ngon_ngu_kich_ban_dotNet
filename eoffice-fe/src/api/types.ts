import type { DocumentStatus, WorkflowAction } from '../constants/documentStatuses'
import type { Role } from '../constants/roles'

// ==========================================
// 1. COMMON & SYSTEM ENUMS
// ==========================================

export type { DocumentStatus, WorkflowAction }
export type { Role }

export type DocumentSecurityLevel = 'NORMAL' | 'CONFIDENTIAL' | 'SECRET'
export type DocumentUrgencyLevel = 'NORMAL' | 'URGENT' | 'TOP_URGENT'
export type SubmissionRoute = 'REVIEW' | 'LEADER_APPROVAL' | 'CLERK_QUEUE'
export type PkiCaState = 'NOT_INITIALIZED' | 'READY' | 'EXPIRED' | 'RECOVERY_REQUIRED'
export type OverallSignatureStatus = 'VALID' | 'WARNING' | 'INVALID' | 'INDETERMINATE'

export type ApiQuery = Record<string, string | number | boolean | undefined>
export type ApiPayload = Record<string, unknown>

// ==========================================
// 2. BASE WRAPPER & PAGINATION CONTRACTS
// ==========================================

export interface BaseResponse<T> {
  success: boolean
  message: string
  data: T
  timestamp?: number | string
  code?: string
  errorCode?: string
  correlationId?: string
}

export interface SortInfo {
  empty: boolean
  sorted: boolean
  unsorted: boolean
}

export interface PageResponse<T> {
  content: T[]
  pageNumber?: number
  pageSize?: number
  totalElements: number
  totalPages: number
  first?: boolean
  last?: boolean
  size?: number
  number?: number
  sort?: SortInfo
  numberOfElements?: number
  empty?: boolean
}

export interface ApiErrorResponse {
  success: false
  message: string
  errorCode: string
  timestamp: string | number
  data?: null | Record<string, string>
}

// ==========================================
// 3. AUTH & PROFILE MODULE
// ==========================================

export interface LoginRequest {
  username: string
  password?: string
}

export interface TokenUser {
  id: number
  username: string
  displayName?: string
  name?: string
  fullName?: string
  email: string
  avatarUrl?: string
  role: Role
  passwordExpiredAt?: string
  mustChangePassword?: boolean
  profileCompleted?: boolean
  dateOfBirth?: string
  gender?: string
  nationalIdNumber?: string
  contactEmail?: string
  contactPhone?: string
  address?: string
  employeeCode?: string
  academicTitle?: string
  academicDegree?: string
  partyMembershipDate?: string
  employmentStatusCd?: string
  joinOrgDate?: string
  userStatusCd?: string
}

export interface LoginResponse {
  accessToken: string
  expiresIn: number
  user: TokenUser
}

export interface RegisterRequest {
  username: string
  email: string
  password?: string
  role?: Role
}

export interface MeResponse {
  id: number
  username: string
  email: string
  role: Role
  userStatusCd: string
  mustChangePassword: boolean
  passwordExpiredAt?: string
  lastLoginAt?: string
  fullName?: string
  dateOfBirth?: string
  gender?: string
  nationalIdNumber?: string
  avatarUrl?: string
  contactEmail?: string
  contactPhone?: string
  address?: string
  employeeCode?: string
  academicTitle?: string
  academicDegree?: string
  partyMembershipDate?: string
  employmentStatusCd?: string
  joinOrgDate?: string
  profileCompleted: boolean
  // compatibility with TokenUser
  displayName?: string
}

export interface CompleteProfileRequest {
  fullName: string
  employeeCode?: string
  dateOfBirth?: string // yyyy-MM-dd
  gender?: string      // MALE / FEMALE / OTHER
  contactEmail?: string
  contactPhone?: string
  address?: string
  academicTitle?: string
  academicDegree?: string
  joinOrgDate?: string
  employmentStatusCd?: string
  avatarUrl?: string
  nationalIdNumber?: string
  partyMembershipDate?: string
}

export interface CompleteProfileResponse {
  accessToken: string
  expiresIn: number
  profile: MeResponse | TokenUser
}

export interface ForgotPasswordRequest {
  email: string
}

export interface ResetPasswordRequest {
  token: string
  newPassword?: string
}

// ==========================================
// 4. ADMIN USERS & PROFILE MANAGEMENT
// ==========================================

export interface UserSummaryResponse {
  id: number
  username: string
  email: string
  role: Role
  userStatusCd: string
  mustChangePassword: boolean
  createdDate: string
  updatedDate: string
}

export interface UserDetailResponse {
  id: number
  username: string
  email: string
  role: Role
  userStatusCd: string
  mustChangePassword: boolean
  passwordExpiredAt?: string
  lockoutUntil?: string
  failedLoginAttempts: number
  lastLoginAt?: string
  deleted: boolean
  profileCompleted: boolean
  fullName?: string
  employeeCode?: string
  dateOfBirth?: string
  gender?: string
  contactEmail?: string
  contactPhone?: string
  address?: string
  academicTitle?: string
  academicDegree?: string
  nationalIdNumber?: string
  partyMembershipDate?: string
  joinOrgDate?: string
  employmentStatusCd?: string
  createdDate: string
  updatedDate: string
}

export type AdminUser = UserDetailResponse

export interface CreateAdminUserRequest {
  username: string
  email: string
  password?: string
  role: Role
  mustChangePassword?: boolean
  fullName?: string
}

export type CreateUserRequest = CreateAdminUserRequest

export interface UpdateAdminUserRequest {
  username?: string
  email?: string
  password?: string
  role?: Role
  mustChangePassword?: boolean
}

export type UpdateUserRequest = UpdateAdminUserRequest

export interface UpdateAdminUserRoleRequest {
  role: Role
}

// ==========================================
// 5. POSITION ASSIGNMENT & ORG NODES
// ==========================================

export interface PositionAssignmentResponse {
  id: number
  userLoginId: number
  username?: string
  orgNodeId: number
  orgNodeNameVn: string
  positionCd: string
  positionName: string
  effectiveFrom: string
  effectiveTo?: string
  actualDismissalDate?: string | null
  dismissalReasonCd?: string | null
  dismissalNote?: string | null
  deleteFlg: boolean
  createdDate: string
  updatedDate: string
}

export interface PositionAssignmentCreateRequest {
  userLoginId: number
  orgNodeId: number
  positionCd: string
  isPrimary?: boolean
  decisionNumber?: string
  effectiveFrom?: string // ISO 8601 UTC
  effectiveTo?: string
}

export interface PositionAssignmentUpdateRequest {
  effectiveTo?: string
  actualDismissalDate?: string | null
  dismissalReasonCd?: string | null
  dismissalNote?: string | null
}

export type CreatePositionAssignmentRequest = PositionAssignmentCreateRequest
export type DismissPositionAssignmentRequest = PositionAssignmentUpdateRequest

export interface PositionAssignmentFilterParams extends ApiQuery {
  atTime?: string
  page?: number
  size?: number
  sort?: string
}

export interface OrgNodeResponse {
  id: number
  parentId?: number | null
  code: string
  nameVn: string
  nameEn?: string
  typeCd: string
  orgOrder: number
  children?: OrgNodeResponse[]
  name?: string // alias for UI
}

export type OrgNode = OrgNodeResponse

export interface CreateOrgNodeRequest {
  parentId?: number | null
  code: string
  nameVn: string
  nameEn?: string
  typeCd?: string
  orgOrder?: number
}

export interface UpdateOrgNodeRequest {
  id?: number
  parentId?: number | null
  code?: string
  nameVn: string
  nameEn?: string
  typeCd?: string
  orgOrder?: number
}

// ==========================================
// 6. DICTIONARY & DOCUMENT BOOKS
// ==========================================

export interface DictionaryItemResponse {
  id: number
  groupCd: string
  itemCd: string
  nameVn: string
  nameEn?: string
  displayOrder: number
  activeFlg: boolean
  createdDate?: string
  updatedDate?: string
  name?: string
  code?: string
}

export type DictionaryItem = DictionaryItemResponse

export interface CreateDictionaryItemRequest {
  groupCd: string
  itemCd: string
  nameVn: string
  nameEn?: string
  displayOrder?: number
  activeFlg?: boolean
}

export interface UpdateDictionaryItemRequest {
  nameVn?: string
  nameEn?: string
  displayOrder?: number
  activeFlg?: boolean
}

export interface DocumentBookResponse {
  id: number
  bookCode: string
  bookName: string
  year: number
  bookLevel: number // 1: Cấp Trường, 2: Cấp Đơn vị
  documentTypeId: number
  documentTypeName?: string
  documentTypeCd?: string
  orgNodeId: number
  orgNodeName?: string
  orgNodeCode?: string
  currentNumber: number
  numberPattern: string
  isClosed: boolean
  createdDate?: string
  updatedDate?: string
  createdBy?: string
  updatedBy?: string
}

export interface CreateDocumentBookRequest {
  bookCode: string
  bookName: string
  year: number
  bookLevel: number
  documentTypeId: number
  orgNodeId: number
  numberPattern: string
}

export interface UpdateDocumentBookRequest {
  bookName?: string
  numberPattern?: string
}

export interface AssignDocumentNumberRequest {
  bookId: number
  effectiveDate?: string // yyyy-MM-dd
  documentId?: number
}

export interface AssignDocumentNumberResponse {
  documentNumber: string
  bookId: number
  bookName?: string
  currentNumber: number
  effectiveDate: string
  documentId?: number
  signatureHash?: string
  signedPdfPath?: string
}

// ==========================================
// 7. DOCUMENTS & ATTACHMENTS & VERSIONS
// ==========================================

export interface DocumentResponse {
  id: number
  testDocument?: boolean
  draftCode: string
  title: string
  summary?: string
  content?: string
  documentTypeCd: string
  documentTypeName?: string
  issuingOrgNodeId: number
  issuingOrgNodeName: string
  drafterId: number
  drafterUsername: string
  drafterFullName: string
  status: DocumentStatus
  statusDescription: string
  currentVersion: number
  securityLevel: DocumentSecurityLevel
  urgencyLevel: DocumentUrgencyLevel
  submittedAt?: string
  createdDate: string
  updatedDate: string
  officialNumber?: string
  documentBookId?: number
  documentBookCode?: string
  issueDate?: string
  effectiveDate?: string
  officialFilePath?: string
  officialHash?: string
  // backward-compatibility aliases
  creatorUserId?: number
  creatorUsername?: string
  creatorFullName?: string
}

export interface DraftOptionsResponse {
  issuingOrgs: Array<{
    id: number
    code: string
    name: string
    typeCd: string
  }>
  issuingOrgRequired: boolean
  adminSimulationEnabled: boolean
}

export interface EligibleApproverResponse {
  userId: number
  username: string
  fullName: string
  email?: string
  positionCd?: string
  positionName?: string
  orgNodeId?: number
  orgNodeName?: string
}

export interface HandoverOptionsResponse {
  approvers: Array<{
    userId: number
    fullName: string
    positionName: string
    [key: string]: unknown
  }>
  [key: string]: unknown
}

export interface SubmissionOptionsResponse {
  selectionMode: 'SELECT' | 'AUTO' | 'QUEUE'
  routes: Array<{
    route: SubmissionRoute
    nextStatus: DocumentStatus
    approvers: EligibleApproverResponse[]
  }>
}

export interface DocumentAttachmentResponse {
  id: number
  documentId: number
  documentVersionId?: number
  originalFileName: string
  fileExtension: string
  mimeType: string
  fileSizeBytes: number
  sha256Checksum?: string
  isMainDocument: boolean
  uploadedByUserId: number
  uploadedByUsername?: string
  createdDate?: string
}

export interface DocumentVersionResponse {
  id: number
  documentId: number
  versionNumber: number
  title: string
  summary?: string
  content?: string
  changeSummary?: string
  createdByUserId?: number
  createdByUsername?: string
  createdDate?: string
}

export interface VersionCompareResponse {
  fromVersionNumber?: number
  toVersionNumber?: number
  titleChanged: boolean
  oldTitle?: string
  newTitle?: string
  summaryChanged: boolean
  oldSummary?: string
  newSummary?: string
  contentChanged: boolean
  oldContent?: string
  newContent?: string
}

export interface DocumentTimelineItem {
  id?: number | string
  action?: string
  actionType?: string
  event?: string
  fromStatus?: string
  toStatus?: string
  comment?: string
  note?: string
  leadershipInstruction?: string
  actorUsername?: string
  actorName?: string
  performedBy?: string
  userName?: string
  performedAt?: string
  actionDate?: string
  createdDate?: string
  timestamp?: string
  createdAt?: string
  description?: string
  actorFullName?: string
  status?: string
  [key: string]: unknown
}

export interface DocumentAttachmentItem {
  id: string | number
  fileName?: string
  originalFileName?: string
  fileExtension?: string
  fileSize?: number
  fileSizeBytes?: number
  contentType?: string
  mimeType?: string
  isMainDocument?: boolean
  isMain?: boolean
  uploadedByUsername?: string
  createdDate?: string
  [key: string]: unknown
}

export type TimelineItem = DocumentTimelineItem
export type AttachmentItem = DocumentAttachmentItem

export interface DocumentDetailResponse {
  id: number
  testDocument?: boolean
  title: string
  documentTypeCd: string
  issuingOrgId?: number
  issuingOrgNodeId?: number
  issuingOrgName?: string
  issuingOrgNodeName?: string
  drafterId: number
  drafterUsername: string
  drafterFullName?: string
  signerId?: number
  signerUsername?: string
  urgencyLevelCd?: string
  securityLevelCd?: string
  status: DocumentStatus
  officialNumber?: string
  issueDate?: string
  effectiveDate?: string
  officialHash?: string
  primaryFileUrl?: string
  primaryFilePath?: string
  officialFileUrl?: string
  officialFilePath?: string
  recipientsText?: string
  summary?: string
  content?: string
  draftCode?: string
  statusDescription?: string
  document?: DocumentResponse
  attachments?: DocumentAttachmentResponse[]
  versions?: DocumentVersionResponse[]
  // backward-compatibility aliases
  creatorUserId?: number
  creatorUsername?: string
  creatorFullName?: string
}

export interface DocumentFilterRequest {
  keyword?: string
  status?: DocumentStatus
  orgNodeId?: number
  page?: number // 0-based, default: 0
  size?: number // min: 1, max: 100, default: 20
}

export interface DocumentCreateRequest {
  title: string
  summary: string // Bắt buộc (@NotBlank)
  content?: string
  documentTypeCd: string
  issuingOrgNodeId: number
  securityLevel: DocumentSecurityLevel // Bắt buộc (@NotNull, default: 'NORMAL')
  urgencyLevel: DocumentUrgencyLevel // Bắt buộc (@NotNull, default: 'NORMAL')
}

export interface DocumentUpdateRequest {
  title: string
  summary: string // Bắt buộc (@NotBlank)
  content?: string
  documentTypeCd?: string
  issuingOrgNodeId?: number
  securityLevel?: DocumentSecurityLevel
  urgencyLevel?: DocumentUrgencyLevel
  changeSummary?: string
  saveNewVersion?: boolean // default: true
}

// UI Draft and Item aliases
export interface DocumentDraft extends Partial<DocumentResponse> {
  attachments?: Array<{ id: number | string; originalFileName?: string; isMainDocument?: boolean; fileExtension?: string }>
  documentTypeId?: number
  issuingOrgId?: number
  [key: string]: unknown
}

export interface DocumentItem extends Partial<DocumentResponse> {
  docCode?: string
  ref?: string
  type?: string
  statusCd?: DocumentStatus
  urgencyLevelCd?: string
  issuingDeptName?: string
  unit?: string
  author?: string
}

// ==========================================
// 8. WORKFLOW & APPROVAL CONTRACTS
// ==========================================

export interface SubmitApprovalRequest {
  approverUserId?: number
  route?: SubmissionRoute
  submitNote?: string
  // backward-compatibility
  reviewerId?: number
  leaderId?: number
  comment?: string
}

export interface RecallApprovalRequest {
  recallReason?: string
}

export interface DocumentInitialSignRequest {
  comment?: string
}

export interface DocumentApproveRequest {
  comment?: string
  leadershipInstruction?: string
  assignedOrgNodeId?: number
  signaturePage?: number
  signatureX?: number
  signatureY?: number
  signatureWidth?: number
  signatureHeight?: number
}

export interface DocumentRevisionRequest {
  comment: string // Bắt buộc @NotBlank
}

export interface DocumentRejectRequest {
  comment: string // Bắt buộc @NotBlank
}

export interface DocumentPublishRequest {
  bookId?: number
  documentBookId?: number // alias
  officialNumber?: string
  issueDate?: string     // ISO-8601 UTC
  effectiveDate?: string // ISO-8601 UTC (>= issueDate)
  comment?: string
  isPublicToAll?: boolean
  recipientOrgIds?: number[]
  signaturePage?: number
  signatureX?: number
  signatureY?: number
  signatureWidth?: number
  signatureHeight?: number
}

export interface DocumentRevokeRequest {
  comment: string // Bắt buộc @NotBlank
}

export interface DocumentWorkflowLogResponse {
  id: number
  documentId: number
  action: WorkflowAction | string
  actionName?: string
  actorId?: number
  actorUsername?: string
  actorRole?: string
  fromStatus?: DocumentStatus
  toStatus?: DocumentStatus
  comment?: string
  leadershipInstruction?: string
  assignedOrgNodeId?: number
  assignedOrgNodeName?: string
  signatureHash?: string
  createdDate: string
}

export interface WorkflowTimelineResponse {
  id: number
  documentId: number
  actorUsername: string
  actorRole: string
  action: WorkflowAction | string
  comment?: string
  createdAt: string
}

export interface PendingDocumentResponse {
  id: number
  title: string
  status: DocumentStatus
  currentHolder?: string
  updatedAt?: string
  pendingDays: number
  isOverdue: boolean
}

// ==========================================
// 9. CHỮ KÝ SỐ PKI & KIỂM ĐỊNH TÍNH TOÀN VẸN
// ==========================================

export interface SignatureItemResponse {
  index: number
  fieldName: string
  userId?: string
  signerName: string
  signerTitle: string
  organizationUnit?: string
  serialHex?: string
  signDate: string
  // 7 tiêu chí kiểm định
  integrityPass: boolean
  integrityDetails?: string
  chainPass: boolean
  chainDetails?: string
  validityPass: boolean
  validityDetails?: string
  keyUsagePass: boolean
  keyUsageDetails?: string
  revocationPass: boolean
  revocationDetails?: string
  coveragePass: boolean
  coverageDetails?: string
  identityPass: boolean
  identityDetails?: string
  fullyValid: boolean
}

export type SignatureCriteriaItem = SignatureItemResponse

export interface DocumentSignatureVerifyResponse {
  documentId: number
  documentTitle?: string
  overallStatus: OverallSignatureStatus
  overallStatusDesc: string
  totalSignatures: number
  signatures: SignatureItemResponse[]
  warningsOrErrors?: string[]
  summaryMessage?: string
}

export type SignatureVerificationResponse = DocumentSignatureVerifyResponse

export interface IntegrityVerifyResponse {
  valid: boolean
  documentId: number
  officialNumber: string
  hashStored: string
  hashComputed: string
  verifiedAt: string
}

export interface PkiCaDiagnostics {
  reason: string
  caRecordExists: boolean
  hasSigningHistory?: boolean
}

export interface PkiCaStatusResponse {
  state: PkiCaState
  canInitialize: boolean
  subject?: string | null
  fingerprintSha256?: string | null
  notBefore?: string | null
  notAfter?: string | null
  diagnostics?: PkiCaDiagnostics
}

// ==========================================
// 10. FILE STORAGE & AUDIT LOGS
// ==========================================

export interface StoredFileResponse {
  id: string
  originalFileName: string
  contentType: string
  sizeBytes: number
  metadata?: Record<string, unknown>
}

export interface UserAuditLogResponse {
  id: string // UUID
  username?: string
  user?: string
  email?: string
  userAgent?: string
  clientIp?: string
  ip?: string
  requestUri?: string
  resource?: string
  methodName?: string
  action?: string
  executionTimeMs?: number
  executionTime?: number
  paramContent?: string
  createdDate?: string
  createdAt?: string
  status?: string
  detail?: string
}

export interface ChangeHistoryLogResponse {
  id: string // UUID
  tableName: string
  objectId: string
  action: 'INSERT' | 'UPDATE' | 'DELETE' | string
  changedBy: string
  changedAt?: string
  changedDate?: string
  createdDate?: string
  sourceService?: string
  beforeData?: Record<string, unknown> | string
  afterData?: Record<string, unknown> | string
  changedFields?: string[] | string
}

export interface StoredFileItem {
  id: string | number
  fileName?: string
  originalFileName?: string
  name?: string
  fileSize?: number
  size?: number
  contentType?: string
  mimeType?: string
  provider?: string
  storagePath?: string
  metadata?: Record<string, unknown> | string
  createdDate?: string
  createdAt?: string
  updatedDate?: string
  uploadedBy?: string
  sizeBytes?: number
  fileSizeBytes?: number
  uploadDate?: string
}
