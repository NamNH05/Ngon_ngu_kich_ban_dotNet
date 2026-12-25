using Microsoft.EntityFrameworkCore;

namespace EOffice.Api.Data;

public class EOfficeDbContext : DbContext
{
    public EOfficeDbContext(DbContextOptions<EOfficeDbContext> options) : base(options) { }

    public DbSet<UserLogin> UserLogins => Set<UserLogin>();
    public DbSet<UserInfo> UserInfos => Set<UserInfo>();
    public DbSet<RefreshToken> RefreshTokens => Set<RefreshToken>();
    public DbSet<PasswordResetToken> PasswordResetTokens => Set<PasswordResetToken>();
    public DbSet<OrgNode> OrgNodes => Set<OrgNode>();
    public DbSet<DictionaryItem> DictionaryItems => Set<DictionaryItem>();
    public DbSet<PositionAssignment> PositionAssignments => Set<PositionAssignment>();
    public DbSet<PositionPermission> PositionPermissions => Set<PositionPermission>();
    public DbSet<RolePermission> RolePermissions => Set<RolePermission>();
    public DbSet<DocumentBook> DocumentBooks => Set<DocumentBook>();
    public DbSet<Document> Documents => Set<Document>();
    public DbSet<DocumentVersion> DocumentVersions => Set<DocumentVersion>();
    public DbSet<DocumentAttachment> DocumentAttachments => Set<DocumentAttachment>();
    public DbSet<DocumentApprovalRequest> DocumentApprovalRequests => Set<DocumentApprovalRequest>();
    public DbSet<DocumentProcessLog> DocumentProcessLogs => Set<DocumentProcessLog>();
    public DbSet<DocumentWorkflowLog> DocumentWorkflowLogs => Set<DocumentWorkflowLog>();
    public DbSet<DocumentDistribution> DocumentDistributions => Set<DocumentDistribution>();
    public DbSet<FileStorageMetadata> FileStorageMetadatas => Set<FileStorageMetadata>();
    public DbSet<PkiCa> PkiCas => Set<PkiCa>();
    public DbSet<PkiUserKeystore> PkiUserKeystores => Set<PkiUserKeystore>();
    public DbSet<UserAuditLog> UserAuditLogs => Set<UserAuditLog>();
    public DbSet<ChangeHistoryLog> ChangeHistoryLogs => Set<ChangeHistoryLog>();
    public DbSet<ChatSession> ChatSessions => Set<ChatSession>();
    public DbSet<ChatMessage> ChatMessages => Set<ChatMessage>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);

        modelBuilder.Entity<UserLogin>()
            .HasOne(u => u.UserInfo)
            .WithOne(i => i.UserLogin)
            .HasForeignKey<UserInfo>(i => i.UserLoginId);
    }
}
