using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace EOffice.Api.Data;

public abstract class AuditableEntity
{
    [Column("delete_flg")]
    public bool DeleteFlg { get; set; } = false;

    [Column("created_by")]
    public string? CreatedBy { get; set; }

    [Column("created_date")]
    public DateTimeOffset CreatedDate { get; set; } = DateTimeOffset.UtcNow;

    [Column("updated_by")]
    public string? UpdatedBy { get; set; }

    [Column("updated_date")]
    public DateTimeOffset? UpdatedDate { get; set; }
}

[Table("user_logins")]
public class UserLogin : AuditableEntity
{
    [Key]
    [Column("id")]
    public long Id { get; set; }

    [Column("username")]
    public string Username { get; set; } = string.Empty;

    [Column("email")]
    public string? Email { get; set; }

    [Column("password_hash")]
    public string PasswordHash { get; set; } = string.Empty;

    [Column("role")]
    public string Role { get; set; } = "USER";

    [Column("user_status_cd")]
    public string UserStatusCd { get; set; } = "ACTIVE";

    [Column("must_change_password")]
    public bool MustChangePassword { get; set; }

    [Column("password_expired_at")]
    public DateTimeOffset? PasswordExpiredAt { get; set; }

    [Column("failed_login_attempts")]
    public int FailedLoginAttempts { get; set; }

    [Column("lockout_until")]
    public DateTimeOffset? LockoutUntil { get; set; }

    [Column("last_login_at")]
    public DateTimeOffset? LastLoginAt { get; set; }

    public UserInfo? UserInfo { get; set; }
}

[Table("user_infos")]
public class UserInfo : AuditableEntity
{
    [Key]
    [Column("id")]
    public long Id { get; set; }

    [Column("user_login_id")]
    public long UserLoginId { get; set; }

    [Column("full_name")]
    public string FullName { get; set; } = string.Empty;

    [Column("date_of_birth")]
    public DateOnly? DateOfBirth { get; set; }

    [Column("gender")]
    public string? Gender { get; set; }

    [Column("national_id_number")]
    public string? NationalIdNumber { get; set; }

    [Column("avatar_url")]
    public string? AvatarUrl { get; set; }

    [Column("contact_email")]
    public string? ContactEmail { get; set; }

    [Column("contact_phone")]
    public string? ContactPhone { get; set; }

    [Column("address")]
    public string? Address { get; set; }

    [Column("employee_code")]
    public string? EmployeeCode { get; set; }

    [Column("academic_title")]
    public string? AcademicTitle { get; set; }

    [Column("academic_degree")]
    public string? AcademicDegree { get; set; }

    [Column("party_membership_date")]
    public DateOnly? PartyMembershipDate { get; set; }

    [Column("employment_status_cd")]
    public string EmploymentStatusCd { get; set; } = "ACTIVE";

    [Column("join_org_date")]
    public DateOnly? JoinOrgDate { get; set; }

    public UserLogin? UserLogin { get; set; }
}

[Table("refresh_tokens")]
public class RefreshToken
{
    [Key]
    [Column("id")]
    public long Id { get; set; }

    [Column("user_id")]
    public long UserId { get; set; }

    [Column("rt")]
    public string Rt { get; set; } = string.Empty;

    [Column("expires_at")]
    public DateTimeOffset ExpiresAt { get; set; }

    [Column("is_revoked")]
    public bool IsRevoked { get; set; }
}

[Table("password_reset_tokens")]
public class PasswordResetToken : AuditableEntity
{
    [Key]
    [Column("id")]
    public long Id { get; set; }

    [Column("user_login_id")]
    public long UserLoginId { get; set; }

    [Column("token_hash")]
    public string TokenHash { get; set; } = string.Empty;

    [Column("expires_at")]
    public DateTimeOffset ExpiresAt { get; set; }

    [Column("used_at")]
    public DateTimeOffset? UsedAt { get; set; }
}

[Table("org_nodes")]
public class OrgNode : AuditableEntity
{
    [Key]
    [Column("id")]
    public long Id { get; set; }

    [Column("parent_id")]
    public long? ParentId { get; set; }

    [Column("code")]
    public string Code { get; set; } = string.Empty;

    [Column("name_vn")]
    public string NameVn { get; set; } = string.Empty;

    [Column("name_en")]
    public string NameEn { get; set; } = string.Empty;

    [Column("type_cd")]
    public string TypeCd { get; set; } = string.Empty;

    [Column("org_order")]
    public int? OrgOrder { get; set; }
}

[Table("dictionary_items")]
public class DictionaryItem : AuditableEntity
{
    [Key]
    [Column("id")]
    public long Id { get; set; }

    [Column("group_cd")]
    public string GroupCd { get; set; } = string.Empty;

    [Column("item_cd")]
    public string ItemCd { get; set; } = string.Empty;

    [Column("name_vn")]
    public string NameVn { get; set; } = string.Empty;

    [Column("name_en")]
    public string NameEn { get; set; } = string.Empty;

    [Column("display_order")]
    public int DisplayOrder { get; set; }

    [Column("active_flg")]
    public bool ActiveFlg { get; set; } = true;
}

[Table("position_assignments")]
public class PositionAssignment : AuditableEntity
{
    [Key]
    [Column("id")]
    public long Id { get; set; }

    [Column("user_login_id")]
    public long UserLoginId { get; set; }

    [Column("org_node_id")]
    public long OrgNodeId { get; set; }

    [Column("position_cd")]
    public string PositionCd { get; set; } = string.Empty;

    [Column("effective_from")]
    public DateTimeOffset EffectiveFrom { get; set; }

    [Column("effective_to")]
    public DateTimeOffset? EffectiveTo { get; set; }

    [Column("actual_dismissal_date")]
    public DateTimeOffset? ActualDismissalDate { get; set; }

    [Column("dismissal_reason_cd")]
    public string? DismissalReasonCd { get; set; }

    [Column("dismissal_note")]
    public string? DismissalNote { get; set; }
}

[Table("position_permissions")]
public class PositionPermission : AuditableEntity
{
    [Key]
    [Column("id")]
    public long Id { get; set; }

    [Column("position_cd")]
    public string PositionCd { get; set; } = string.Empty;

    [Column("permission_cd")]
    public string PermissionCd { get; set; } = string.Empty;

    [Column("inherit_to_children")]
    public bool InheritToChildren { get; set; }
}

[Table("role_permissions")]
public class RolePermission : AuditableEntity
{
    [Key]
    [Column("id")]
    public long Id { get; set; }

    [Column("role")]
    public string Role { get; set; } = string.Empty;

    [Column("permission_cd")]
    public string PermissionCd { get; set; } = string.Empty;
}

[Table("document_books")]
public class DocumentBook : AuditableEntity
{
    [Key]
    [Column("id")]
    public long Id { get; set; }

    [Column("book_code")]
    public string BookCode { get; set; } = string.Empty;

    [Column("book_name")]
    public string BookName { get; set; } = string.Empty;

    [Column("book_year")]
    public int BookYear { get; set; }

    [Column("book_level")]
    public int BookLevel { get; set; }

    [Column("document_type_id")]
    public long DocumentTypeId { get; set; }

    [Column("org_node_id")]
    public long OrgNodeId { get; set; }

    [Column("current_number")]
    public int CurrentNumber { get; set; }

    [Column("number_pattern")]
    public string NumberPattern { get; set; } = string.Empty;

    [Column("is_closed")]
    public bool IsClosed { get; set; }
}

[Table("documents")]
public class Document
{
    [Key]
    [Column("id")]
    public long Id { get; set; }

    [Column("draft_code")]
    public string? DraftCode { get; set; }

    [Column("title")]
    public string Title { get; set; } = string.Empty;

    [Column("summary")]
    public string? Summary { get; set; }

    [Column("content")]
    public string? Content { get; set; }

    [Column("document_type_cd")]
    public string DocumentTypeCd { get; set; } = string.Empty;

    [Column("issuing_org_node_id")]
    public long? IssuingOrgNodeId { get; set; }

    [Column("issuing_org_id")]
    public long? IssuingOrgId { get; set; }

    [Column("drafter_id")]
    public long DrafterId { get; set; }

    [Column("signer_id")]
    public long? SignerId { get; set; }

    [Column("current_version")]
    public int CurrentVersion { get; set; } = 1;

    [Column("security_level")]
    public string SecurityLevel { get; set; } = "NORMAL";

    [Column("urgency_level")]
    public string UrgencyLevel { get; set; } = "NORMAL";

    [Column("submitted_at")]
    public DateTimeOffset? SubmittedAt { get; set; }

    [Column("urgency_level_cd")]
    public string UrgencyLevelCd { get; set; } = "NORMAL";

    [Column("security_level_cd")]
    public string SecurityLevelCd { get; set; } = "NORMAL";

    [Column("status")]
    public string Status { get; set; } = "DRAFT";

    [Column("parent_document_id")]
    public long? ParentDocumentId { get; set; }

    [Column("recipients_text")]
    public string? RecipientsText { get; set; }

    [Column("official_number")]
    public string? OfficialNumber { get; set; }

    [Column("issue_date")]
    public DateTimeOffset? IssueDate { get; set; }

    [Column("effective_date")]
    public DateTimeOffset? EffectiveDate { get; set; }

    [Column("official_hash")]
    public string? OfficialHash { get; set; }

    [Column("primary_file_path")]
    public string? PrimaryFilePath { get; set; }

    [Column("official_file_path")]
    public string? OfficialFilePath { get; set; }

    [Column("delete_flg")]
    public bool DeleteFlg { get; set; } = false;

    [Column("created_by")]
    public string? CreatedBy { get; set; }

    [Column("created_date")]
    public DateTimeOffset? CreatedDate { get; set; } = DateTimeOffset.UtcNow;

    [Column("updated_by")]
    public string? UpdatedBy { get; set; }

    [Column("updated_date")]
    public DateTimeOffset? UpdatedDate { get; set; }

    [Column("document_book_id")]
    public long? DocumentBookId { get; set; }

    [Column("is_test_document")]
    public bool IsTestDocument { get; set; } = false;
}

[Table("document_versions")]
public class DocumentVersion : AuditableEntity
{
    [Key]
    [Column("id")]
    public long Id { get; set; }

    [Column("document_id")]
    public long DocumentId { get; set; }

    [Column("version_number")]
    public int VersionNumber { get; set; }

    [Column("title")]
    public string Title { get; set; } = string.Empty;

    [Column("summary")]
    public string Summary { get; set; } = string.Empty;

    [Column("content")]
    public string? Content { get; set; }

    [Column("change_summary")]
    public string? ChangeSummary { get; set; }

    [Column("created_by_user_id")]
    public long CreatedByUserId { get; set; }
}

[Table("document_attachments")]
public class DocumentAttachment : AuditableEntity
{
    [Key]
    [Column("id")]
    public long Id { get; set; }

    [Column("document_id")]
    public long DocumentId { get; set; }

    [Column("document_version_id")]
    public long? DocumentVersionId { get; set; }

    [Column("original_file_name")]
    public string OriginalFileName { get; set; } = string.Empty;

    [Column("storage_file_name")]
    public string StorageFileName { get; set; } = string.Empty;

    [Column("storage_path")]
    public string StoragePath { get; set; } = string.Empty;

    [Column("file_extension")]
    public string FileExtension { get; set; } = string.Empty;

    [Column("mime_type")]
    public string MimeType { get; set; } = string.Empty;

    [Column("file_size_bytes")]
    public long FileSizeBytes { get; set; }

    [Column("sha256_checksum")]
    public string Sha256Checksum { get; set; } = string.Empty;

    [Column("is_main_document")]
    public bool IsMainDocument { get; set; }

    [Column("uploaded_by_user_id")]
    public long UploadedByUserId { get; set; }
}

[Table("document_approval_requests")]
public class DocumentApprovalRequest : AuditableEntity
{
    [Key]
    [Column("id")]
    public long Id { get; set; }

    [Column("document_id")]
    public long DocumentId { get; set; }

    [Column("sender_user_id")]
    public long SenderUserId { get; set; }

    [Column("approver_user_id")]
    public long ApproverUserId { get; set; }

    [Column("status")]
    public string Status { get; set; } = "PENDING";

    [Column("submit_note")]
    public string? SubmitNote { get; set; }

    [Column("decision_note")]
    public string? DecisionNote { get; set; }

    [Column("submitted_at")]
    public DateTimeOffset SubmittedAt { get; set; } = DateTimeOffset.UtcNow;

    [Column("processed_at")]
    public DateTimeOffset? ProcessedAt { get; set; }
}

[Table("document_process_logs")]
public class DocumentProcessLog : AuditableEntity
{
    [Key]
    [Column("id")]
    public long Id { get; set; }

    [Column("document_id")]
    public long DocumentId { get; set; }

    [Column("actor_user_id")]
    public long ActorUserId { get; set; }

    [Column("action")]
    public string Action { get; set; } = string.Empty;

    [Column("from_status")]
    public string? FromStatus { get; set; }

    [Column("to_status")]
    public string? ToStatus { get; set; }

    [Column("note")]
    public string? Note { get; set; }

    [Column("log_time")]
    public DateTimeOffset LogTime { get; set; } = DateTimeOffset.UtcNow;
}

[Table("document_workflow_logs")]
public class DocumentWorkflowLog
{
    [Key]
    [Column("id")]
    public long Id { get; set; }

    [Column("document_id")]
    public long DocumentId { get; set; }

    [Column("action")]
    public string Action { get; set; } = string.Empty;

    [Column("actor_id")]
    public long ActorId { get; set; }

    [Column("from_status")]
    public string FromStatus { get; set; } = string.Empty;

    [Column("to_status")]
    public string ToStatus { get; set; } = string.Empty;

    [Column("comment")]
    public string? Comment { get; set; }

    [Column("leadership_instruction")]
    public string? LeadershipInstruction { get; set; }

    [Column("assigned_org_node_id")]
    public long? AssignedOrgNodeId { get; set; }

    [Column("signature_hash")]
    public string? SignatureHash { get; set; }

    [Column("delete_flg")]
    public bool DeleteFlg { get; set; } = false;

    [Column("created_by")]
    public string? CreatedBy { get; set; }

    [Column("created_date")]
    public DateTimeOffset? CreatedDate { get; set; } = DateTimeOffset.UtcNow;

    [Column("updated_by")]
    public string? UpdatedBy { get; set; }

    [Column("updated_date")]
    public DateTimeOffset? UpdatedDate { get; set; }

    [Column("approval_request_id")]
    public long? ApprovalRequestId { get; set; }
}

[Table("document_distributions")]
public class DocumentDistribution
{
    [Key]
    [Column("id")]
    public long Id { get; set; }

    [Column("document_id")]
    public long DocumentId { get; set; }

    [Column("target_id")]
    public long? TargetId { get; set; }

    [Column("target_type")]
    public string TargetType { get; set; } = "ORG_NODE";

    [Column("is_read")]
    public bool IsRead { get; set; }

    [Column("read_at")]
    public DateTime? ReadAt { get; set; }

    [Column("created_by")]
    public string? CreatedBy { get; set; }

    [Column("created_date")]
    public DateTimeOffset CreatedDate { get; set; } = DateTimeOffset.UtcNow;

    [Column("updated_by")]
    public string? UpdatedBy { get; set; }

    [Column("updated_date")]
    public DateTimeOffset? UpdatedDate { get; set; }
}

[Table("file_storage_metadata")]
public class FileStorageMetadata : AuditableEntity
{
    [Key]
    [Column("id")]
    public long Id { get; set; }

    [Column("provider")]
    public string Provider { get; set; } = "filesystem";

    [Column("file_id")]
    public string FileId { get; set; } = string.Empty;

    [Column("original_file_name")]
    public string? OriginalFileName { get; set; }

    [Column("content_type")]
    public string? ContentType { get; set; }

    [Column("size_bytes")]
    public long? SizeBytes { get; set; }

    [Column("sha256_checksum")]
    public string? Sha256Checksum { get; set; }

    [Column("storage_path")]
    public string? StoragePath { get; set; }

    [Column("metadata", TypeName = "jsonb")]
    public string? Metadata { get; set; }
}

[Table("pki_ca")]
public class PkiCa
{
    [Key]
    [Column("id")]
    public long Id { get; set; }

    [Column("status")]
    public string Status { get; set; } = "ACTIVE";

    [Column("certificate_pem")]
    public string CertificatePem { get; set; } = string.Empty;

    [Column("keystore_encrypted")]
    public byte[] KeystoreEncrypted { get; set; } = Array.Empty<byte>();

    [Column("encryption_nonce")]
    public byte[] EncryptionNonce { get; set; } = Array.Empty<byte>();

    [Column("encryption_key_id")]
    public string EncryptionKeyId { get; set; } = "default";

    [Column("fingerprint_sha256")]
    public string FingerprintSha256 { get; set; } = string.Empty;

    [Column("created_at")]
    public DateTimeOffset CreatedAt { get; set; } = DateTimeOffset.UtcNow;
}

[Table("pki_user_keystores")]
public class PkiUserKeystore
{
    [Key]
    [Column("id")]
    public long Id { get; set; }

    [Column("user_id")]
    public long UserId { get; set; }

    [Column("ca_id")]
    public long CaId { get; set; }

    [Column("certificate_pem")]
    public string CertificatePem { get; set; } = string.Empty;

    [Column("certificate_serial")]
    public string CertificateSerial { get; set; } = string.Empty;

    [Column("keystore_encrypted")]
    public byte[] KeystoreEncrypted { get; set; } = Array.Empty<byte>();

    [Column("encryption_nonce")]
    public byte[] EncryptionNonce { get; set; } = Array.Empty<byte>();

    [Column("encryption_key_id")]
    public string EncryptionKeyId { get; set; } = "default";

    [Column("created_at")]
    public DateTimeOffset CreatedAt { get; set; } = DateTimeOffset.UtcNow;
}

[Table("user_audit_logs")]
public class UserAuditLog
{
    [Key]
    [Column("id")]
    public Guid Id { get; set; } = Guid.NewGuid();

    [Column("username")]
    public string Username { get; set; } = string.Empty;

    [Column("user_agent")]
    public string? UserAgent { get; set; }

    [Column("client_ip")]
    public string? ClientIp { get; set; }

    [Column("request_uri")]
    public string? RequestUri { get; set; }

    [Column("method_name")]
    public string? MethodName { get; set; }

    [Column("execution_time_ms")]
    public long? ExecutionTimeMs { get; set; }

    [Column("param_content")]
    public string? ParamContent { get; set; }

    [Column("created_date")]
    public DateTimeOffset CreatedDate { get; set; } = DateTimeOffset.UtcNow;
}

[Table("change_history_logs")]
public class ChangeHistoryLog
{
    [Key]
    [Column("id")]
    public Guid Id { get; set; } = Guid.NewGuid();

    [Column("table_name")]
    public string TableName { get; set; } = string.Empty;

    [Column("object_id")]
    public string ObjectId { get; set; } = string.Empty;

    [Column("action")]
    public string Action { get; set; } = string.Empty;

    [Column("changed_by")]
    public string ChangedBy { get; set; } = string.Empty;

    [Column("changed_at")]
    public DateTimeOffset ChangedAt { get; set; } = DateTimeOffset.UtcNow;

    [Column("source_service")]
    public string SourceService { get; set; } = "eoffice-be-dotnet";

    [Column("before_data", TypeName = "jsonb")]
    public string? BeforeData { get; set; }

    [Column("after_data", TypeName = "jsonb")]
    public string? AfterData { get; set; }

    [Column("changed_fields", TypeName = "jsonb")]
    public string? ChangedFields { get; set; }
}
