/**
 * =============================================================================
 * E-OFFICE EPU - COMPLETE TYPESCRIPT TYPE DEFINITIONS (DTO CONTRACTS)
 * Đồng bộ chính xác với hệ thống Backend eoffice-be
 * =============================================================================
 */

// ==========================================
// 1. ENUMS HỆ THỐNG
// ==========================================

export type Role = 'ADMIN' | 'SYSTEM_ADMIN' | 'LEADER' | 'REVIEWER' | 'CLERK' | 'USER';

export type UserStatusCd = 'ACTIVE' | 'LOCKED' | 'DISABLED';

export type EmploymentStatusCd = 'ACTIVE' | 'RETIRED' | 'RESIGNED' | 'ON_LEAVE' | 'OFFICIAL' | 'PROBATION' | 'TERMINATED' | 'LEAVE';

export type OrgNodeType = 'ACADEMY' | 'FACULTY' | 'DEPARTMENT' | 'OFFICE' | 'BOARD' | 'UNIVERSITY' | 'CENTER' | 'MAJOR';

export type DocumentSecurityLevel = 'NORMAL' | 'CONFIDENTIAL' | 'SECRET';

export type DocumentUrgencyLevel = 'NORMAL' | 'URGENT' | 'TOP_URGENT';

export type DocumentStatus =
  | 'DRAFT'
  | 'IN_REVIEW'
  | 'PENDING_APPROVAL'
  | 'PENDING_SIGN'
  | 'APPROVED'
  | 'ISSUED'
  | 'PUBLISHED'
  | 'NEEDS_REVISION'
  | 'REJECTED'
  | 'REVOKED';

export type WorkflowAction =
  | 'SUBMIT'
  | 'SUBMIT_TO_LEADER'
  | 'SUBMIT_TO_CLERK_QUEUE'
  | 'REVIEW_APPROVE'
  | 'REQUEST_REVISION'
  | 'INITIAL_SIGN'
  | 'LEADER_APPROVE'
  | 'SIGN_AND_PUBLISH'
  | 'REJECT'
  | 'WITHDRAW'
  | 'REVOKE';

export type SubmissionRoute = 'REVIEW' | 'LEADER_APPROVAL' | 'CLERK_QUEUE';

export type PkiCaState = 'NOT_INITIALIZED' | 'READY' | 'EXPIRED' | 'RECOVERY_REQUIRED';

export type OverallSignatureStatus = 'VALID' | 'WARNING' | 'INVALID';

// ==========================================
// 2. BASE WRAPPER VÀ PHÂN TRANG (PAGINATION)
// ==========================================

export interface BaseResponse<T> {
  success: boolean;
  message: string;
  data: T;
  errorCode?: string;
  timestamp?: string | number;
}

export interface SortInfo {
  sorted: boolean;
  empty: boolean;
  unsorted: boolean;
}

export interface PageableInfo {
  pageNumber: number;
  pageSize: number;
  sort: SortInfo;
  offset: number;
  paged: boolean;
  unpaged: boolean;
}

/** Phân trang dạng chuẩn hóa PageResponse.java (dùng ở /document-books, /document-books/{id}/assigned-documents) */
export interface PageResponse<T> {
  content: T[];
  page: number; // 1-based (1, 2, ...)
  size: number;
  totalElements: number;
  totalPages: number;
  first: boolean;
  last: boolean;
}

/** Phân trang dạng Spring Data Page<T> (dùng ở /documents/drafts, /admin/users, /position-assignments/**, /documents/pending-*) */
export interface SpringPage<T> {
  content: T[];
  pageable?: PageableInfo;
  totalElements: number;
  totalPages: number;
  last: boolean;
  size?: number;
  pageSize?: number;
  number?: number;
  pageNumber?: number;
  sort?: SortInfo;
  numberOfElements?: number;
  first: boolean;
  empty?: boolean;
}

export interface ApiErrorResponse {
  success: false;
  message: string;
  errorCode: string;
  timestamp: string | number;
  data?: null | Record<string, string>;
}

// ==========================================
// 3. AUTH & PROFILE MODULE
// ==========================================

export interface LoginRequest {
  username: string;
  password?: string;
}

export interface TokenUser {
  id: number;
  username: string;
  displayName: string;
  email: string;
  avatarUrl?: string;
  role: Role;
  passwordExpiredAt?: string;
}

export interface LoginResponse {
  accessToken: string;
  expiresIn: number;
  user: TokenUser;
}

export interface RegisterRequest {
  username: string;
  email: string;
  password?: string;
  role?: Role;
}

export interface MeResponse {
  id: number;
  username: string;
  email: string;
  role: Role;
  userStatusCd: string;
  mustChangePassword: boolean;
  passwordExpiredAt?: string;
  lastLoginAt?: string;
  fullName?: string;
  dateOfBirth?: string;
  gender?: string;
  nationalIdNumber?: string;
  avatarUrl?: string;
  contactEmail?: string;
  contactPhone?: string;
  address?: string;
  employeeCode?: string;
  academicTitle?: string;
  academicDegree?: string;
  partyMembershipDate?: string;
  employmentStatusCd?: string;
  joinOrgDate?: string;
  profileCompleted: boolean;
}

export interface CompleteProfileRequest {
  fullName: string;
  employeeCode: string;
  dateOfBirth: string; // yyyy-MM-dd
  gender: string;      // MALE / FEMALE / OTHER
  contactEmail?: string;
  contactPhone?: string;
  address?: string;
  academicTitle?: string;
  academicDegree?: string;
  joinOrgDate?: string;
  employmentStatusCd?: string;
}

export interface CompleteProfileResponse {
  accessToken: string;
  expiresIn: number;
  profile: MeResponse;
}

export interface ForgotPasswordRequest {
  email: string;
}

export interface ResetPasswordRequest {
  token: string;
  newPassword?: string;
}

// ==========================================
// 4. ADMIN USERS & PROFILE MANAGEMENT
// ==========================================

export interface UserSummaryResponse {
  id: number;
  username: string;
  email: string;
  role: Role;
  userStatusCd: string;
  mustChangePassword: boolean;
  createdDate: string;
  updatedDate: string;
}

export interface UserDetailResponse {
  id: number;
  username: string;
  email: string;
  role: Role;
  userStatusCd: string;
  mustChangePassword: boolean;
  passwordExpiredAt?: string;
  lockoutUntil?: string;
  failedLoginAttempts: number;
  lastLoginAt?: string;
  deleted: boolean;
  profileCompleted: boolean;
  fullName?: string;
  employeeCode?: string;
  dateOfBirth?: string;
  gender?: string;
  contactEmail?: string;
  contactPhone?: string;
  address?: string;
  academicTitle?: string;
  academicDegree?: string;
  joinOrgDate?: string;
  employmentStatusCd?: string;
  createdDate: string;
  updatedDate: string;
}

export interface CreateUserRequest {
  username: string;
  email: string;
  password?: string;
  role: Role;
  mustChangePassword?: boolean;
}

export interface UpdateUserRequest {
  username?: string;
  email?: string;
  role?: Role;
  mustChangePassword?: boolean;
}

// ==========================================
// 5. POSITION ASSIGNMENT & ORG NODES
// ==========================================

export interface PositionAssignmentResponse {
  id: number;
  userLoginId: number;
  username: string;
  orgNodeId: number;
  orgNodeNameVn: string;
  positionCd: string;
  positionName: string;
  effectiveFrom: string;
  effectiveTo?: string;
  actualDismissalDate?: string;
  dismissalReasonCd?: string;
  dismissalNote?: string;
  deleteFlg: boolean;
  createdDate: string;
  updatedDate: string;
}

export interface PositionAssignmentCreateRequest {
  userLoginId: number;
  orgNodeId: number;
  positionCd: string;
  effectiveFrom?: string; // ISO 8601 UTC
  effectiveTo?: string;
}

export interface PositionAssignmentUpdateRequest {
  effectiveTo?: string;
  actualDismissalDate?: string;
  dismissalReasonCd?: string;
  dismissalNote?: string;
}

// Aliases for backwards compatibility
export type CreatePositionAssignmentRequest = PositionAssignmentCreateRequest;
export type DismissPositionAssignmentRequest = PositionAssignmentUpdateRequest;

export interface OrgNodeResponse {
  id: number;
  parentId?: number | null;
  code: string;
  nameVn: string;
  nameEn?: string;
  typeCd: string;
  orgOrder: number;
  children: OrgNodeResponse[];
}

export interface CreateOrgNodeRequest {
  parentId?: number | null;
  code: string;
  nameVn: string;
  nameEn: string;
  typeCd: string;
  orgOrder?: number;
}

export interface UpdateOrgNodeRequest {
  parentId?: number | null;
  nameVn: string;
  nameEn: string;
  orgOrder?: number;
}

// ==========================================
// 6. DICTIONARY & DOCUMENT BOOKS
// ==========================================

export interface DictionaryItemResponse {
  id: number;
  groupCd: string;
  itemCd: string;
  nameVn: string;
  nameEn?: string;
  displayOrder: number;
  activeFlg: boolean;
  createdDate: string;
  updatedDate: string;
}

export interface CreateDictionaryItemRequest {
  groupCd: string;
  itemCd: string;
  nameVn: string;
  nameEn?: string;
  displayOrder?: number;
  activeFlg?: boolean;
}

export interface UpdateDictionaryItemRequest {
  nameVn?: string;
  nameEn?: string;
  displayOrder?: number;
  activeFlg?: boolean;
}

export interface DocumentBookResponse {
  id: number;
  bookCode: string;
  bookName: string;
  year: number;
  bookLevel: number; // 1: Cấp Trường, 2: Cấp Đơn vị
  documentTypeId: number;
  documentTypeName: string;
  documentTypeCd: string;
  orgNodeId: number;
  orgNodeName: string;
  orgNodeCode: string;
  currentNumber: number;
  numberPattern: string;
  isClosed: boolean;
  createdDate: string;
  updatedDate: string;
  createdBy?: string;
  updatedBy?: string;
}

export interface CreateDocumentBookRequest {
  bookCode: string;
  bookName: string;
  year: number;
  bookLevel: number;
  documentTypeId: number;
  orgNodeId: number;
  numberPattern: string;
}

export interface UpdateDocumentBookRequest {
  bookName?: string;
  numberPattern?: string;
}

export interface AssignDocumentNumberRequest {
  bookId: number;
  effectiveDate: string; // yyyy-MM-dd
  documentId?: number;
}

export interface AssignDocumentNumberResponse {
  documentNumber: string;
  bookId: number;
  bookName: string;
  currentNumber: number;
  effectiveDate: string;
  documentId?: number;
  signatureHash?: string;
  signedPdfPath?: string;
}

// ==========================================
// 7. DOCUMENTS & ATTACHMENTS & VERSIONS
// ==========================================

export interface DocumentResponse {
  id: number;
  testDocument?: boolean;
  draftCode: string;
  title: string;
  summary?: string;
  content?: string;
  documentTypeCd: string;
  documentTypeName: string;
  issuingOrgNodeId: number;
  issuingOrgNodeName: string;
  drafterId: number;
  drafterUsername: string;
  drafterFullName: string;
  status: DocumentStatus;
  statusDescription: string;
  currentVersion: number;
  securityLevel: DocumentSecurityLevel;
  urgencyLevel: DocumentUrgencyLevel;
  submittedAt?: string;
  createdDate: string;
  updatedDate: string;
  officialNumber?: string;
  documentBookId?: number;
  documentBookCode?: string;
  issueDate?: string;
  effectiveDate?: string;
  officialFilePath?: string;
  officialHash?: string;
}

export interface DraftOptionsResponse {
  issuingOrgs: Array<{
    id: number;
    code: string;
    name: string;
    typeCd: string;
  }>;
  issuingOrgRequired: boolean;
  adminSimulationEnabled: boolean;
}

export interface SubmissionOptionsResponse {
  selectionMode: 'SELECT' | 'AUTO' | 'QUEUE';
  routes: Array<{
    route: SubmissionRoute;
    nextStatus: DocumentStatus;
    approvers: EligibleApproverResponse[];
  }>;
}

export interface DocumentAttachmentResponse {
  id: number;
  documentId: number;
  documentVersionId?: number;
  originalFileName: string;
  fileExtension: string;
  mimeType: string;
  fileSizeBytes: number;
  sha256Checksum: string;
  isMainDocument: boolean;
  uploadedByUserId: number;
  uploadedByUsername: string;
  createdDate: string;
}

export interface DocumentVersionResponse {
  id: number;
  documentId: number;
  versionNumber: number;
  title: string;
  summary?: string;
  content?: string;
  changeSummary?: string;
  createdByUserId: number;
  createdByUsername: string;
  createdDate: string;
}

export interface VersionCompareResponse {
  fromVersionNumber: number;
  toVersionNumber: number;
  titleChanged: boolean;
  oldTitle?: string;
  newTitle?: string;
  summaryChanged: boolean;
  oldSummary?: string;
  newSummary?: string;
  contentChanged: boolean;
  oldContent?: string;
  newContent?: string;
}

export interface DocumentDetailResponse {
  id: number;
  testDocument?: boolean;
  title: string;
  documentTypeCd: string;
  issuingOrgId: number;
  issuingOrgName: string;
  drafterId: number;
  drafterUsername: string;
  drafterFullName?: string;
  signerId?: number;
  signerUsername?: string;
  urgencyLevelCd: string;
  securityLevelCd: string;
  status: DocumentStatus;
  officialNumber?: string;
  issueDate?: string;
  effectiveDate?: string;
  officialHash?: string;
  primaryFileUrl?: string;
  officialFileUrl?: string;
  recipientsText?: string;
  document: DocumentResponse;
  attachments: DocumentAttachmentResponse[];
  versions: DocumentVersionResponse[];
}

export interface DocumentFilterRequest {
  keyword?: string;
  status?: DocumentStatus;
  orgNodeId?: number;
  page?: number; // 0-based, default: 0
  size?: number; // min: 1, max: 100, default: 20
}

export interface DocumentCreateRequest {
  title: string;
  summary: string; // Bắt buộc (@NotBlank)
  content?: string;
  documentTypeCd: string;
  issuingOrgNodeId: number;
  securityLevel: DocumentSecurityLevel; // Bắt buộc (@NotNull, default: 'NORMAL')
  urgencyLevel: DocumentUrgencyLevel; // Bắt buộc (@NotNull, default: 'NORMAL')
}

export interface DocumentUpdateRequest {
  title: string;
  summary: string; // Bắt buộc (@NotBlank)
  content?: string;
  documentTypeCd: string;
  issuingOrgNodeId: number;
  securityLevel?: DocumentSecurityLevel;
  urgencyLevel?: DocumentUrgencyLevel;
  changeSummary?: string;
  saveNewVersion?: boolean; // default: true
}

export interface EligibleApproverResponse {
  userId: number;
  username: string;
  fullName: string;
  email: string;
  positionCd: string;
  positionName: string;
  orgNodeId: number;
  orgNodeName: string;
}

// ==========================================
// 8. WORKFLOW & APPROVAL CONTRACTS
// ==========================================

export interface SubmitApprovalRequest {
  approverUserId?: number;
  route?: SubmissionRoute;
  submitNote?: string;
}

export interface RecallApprovalRequest {
  recallReason?: string;
}

export interface DocumentInitialSignRequest {
  comment?: string;
}

export interface DocumentApproveRequest {
  comment?: string;
  leadershipInstruction?: string;
  assignedOrgNodeId?: number;
  nextApproverUserId?: number;
  signaturePage?: number;
  signatureX?: number;
  signatureY?: number;
  signatureWidth?: number;
  signatureHeight?: number;
}

export interface HandoverOptionsResponse {
  selectionMode: 'AUTO' | 'SELECT';
  approvers: EligibleApproverResponse[];
}

export interface DocumentRevisionRequest {
  comment: string; // Bắt buộc @NotBlank
}

export interface DocumentRejectRequest {
  comment: string; // Bắt buộc @NotBlank
}

export interface DocumentPublishRequest {
  bookId?: number;
  officialNumber?: string;
  issueDate?: string;     // ISO-8601 UTC
  effectiveDate?: string; // ISO-8601 UTC (>= issueDate)
  comment?: string;
  signaturePage?: number;
  signatureX?: number;
  signatureY?: number;
  signatureWidth?: number;
  signatureHeight?: number;
  recipientOrgIds?: number[];
  isPublicToAll?: boolean;
}

export interface DocumentRevokeRequest {
  comment: string; // Bắt buộc @NotBlank
}

export interface DocumentWorkflowLogResponse {
  id: number;
  documentId: number;
  action: WorkflowAction;
  actionName: string;
  actorId: number;
  actorUsername: string;
  fromStatus: DocumentStatus;
  toStatus: DocumentStatus;
  comment?: string;
  leadershipInstruction?: string;
  assignedOrgNodeId?: number;
  assignedOrgNodeName?: string;
  signatureHash?: string;
  createdDate: string;
}

export interface WorkflowTimelineResponse {
  id: number;
  documentId: number;
  actorUsername: string;
  actorRole: string;
  action: WorkflowAction | string;
  comment?: string;
  createdAt: string;
}

export interface PendingDocumentResponse {
  id: number;
  title: string;
  status: DocumentStatus;
  currentHolder: string;
  updatedAt: string;
  pendingDays: number;
  isOverdue: boolean;
}

// ==========================================
// 9. CHỮ KÝ SỐ PKI & KIỂM ĐỊNH TÍNH TOÀN VẸN
// ==========================================

export interface SignatureItemResponse {
  index: number;
  fieldName: string;
  userId?: string;
  signerName: string;
  signerTitle: string;
  organizationUnit: string;
  serialHex: string;
  signDate: string;
  // 7 tiêu chí kiểm định
  integrityPass: boolean;
  integrityDetails?: string;
  chainPass: boolean;
  chainDetails?: string;
  validityPass: boolean;
  validityDetails?: string;
  keyUsagePass: boolean;
  keyUsageDetails?: string;
  revocationPass: boolean;
  revocationDetails?: string;
  coveragePass: boolean;
  coverageDetails?: string;
  identityPass: boolean;
  identityDetails?: string;
  fullyValid: boolean;
}

export interface DocumentSignatureVerifyResponse {
  documentId: number;
  documentTitle: string;
  overallStatus: OverallSignatureStatus; // 'VALID' | 'WARNING' | 'INVALID'
  overallStatusDesc: string;
  totalSignatures: number;
  signatures: SignatureItemResponse[];
  warningsOrErrors: string[];
  summaryMessage: string;
}

export interface IntegrityVerifyResponse {
  valid: boolean;
  documentId: number;
  officialNumber: string;
  hashStored: string;
  hashComputed: string;
  verifiedAt: string;
}

export interface PkiCaDiagnostics {
  reason: string;
  caRecordExists: boolean;
  hasSigningHistory?: boolean;
}

export interface PkiCaStatusResponse {
  state: PkiCaState;
  canInitialize: boolean;
  subject?: string;
  fingerprintSha256?: string;
  notBefore?: string;
  notAfter?: string;
  diagnostics?: PkiCaDiagnostics;
}

// ==========================================
// 10. FILE STORAGE & AUDIT LOGS
// ==========================================

export interface StoredFileResponse {
  id: string;
  originalFileName: string;
  contentType: string;
  sizeBytes: number;
  metadata?: Record<string, string>;
}

export interface UserAuditLogResponse {
  id: string; // UUID
  username: string;
  userAgent: string;
  clientIp: string;
  requestUri: string;
  methodName: string;
  executionTimeMs: number;
  paramContent?: string;
  createdDate: string;
}

export interface ChangeHistoryLogResponse {
  id: string; // UUID
  tableName: string;
  objectId: string;
  action: 'INSERT' | 'UPDATE' | 'DELETE' | string;
  changedBy: string;
  changedAt: string;
  sourceService: string;
  beforeData?: string;
  afterData?: string;
  changedFields?: string;
}
