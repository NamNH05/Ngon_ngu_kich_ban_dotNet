using Microsoft.EntityFrameworkCore;
using EOffice.Api.Data;

namespace EOffice.Api.Controllers;

public record DocumentDto(
    long Id,
    string? DraftCode,
    string Title,
    string? Summary,
    string? Content,
    string DocumentTypeCd,
    string? DocumentTypeName,
    long? IssuingOrgNodeId,
    string? IssuingOrgName,
    long DrafterId,
    string? DrafterName,
    long? SignerId,
    string? SignerName,
    int CurrentVersion,
    string SecurityLevel,
    string UrgencyLevel,
    string Status,
    string? OfficialNumber,
    DateTimeOffset? SubmittedAt,
    DateTimeOffset? IssueDate,
    DateTimeOffset? EffectiveDate,
    string? OfficialHash,
    string? PrimaryFilePath,
    string? OfficialFilePath,
    long? DocumentBookId,
    DateTimeOffset? CreatedDate,
    DateTimeOffset? UpdatedDate
);

public record DocumentAttachmentDto(
    long Id,
    long DocumentId,
    long? DocumentVersionId,
    string OriginalFileName,
    string FileExtension,
    string MimeType,
    long FileSizeBytes,
    string Sha256Checksum,
    bool IsMainDocument,
    long UploadedByUserId,
    DateTimeOffset CreatedDate
);

public record DocumentVersionDto(
    long Id,
    long DocumentId,
    int VersionNumber,
    string Title,
    string Summary,
    string? Content,
    string? ChangeSummary,
    long CreatedByUserId,
    DateTimeOffset CreatedDate
);

public record DocumentWorkflowLogDto(
    long Id,
    long DocumentId,
    string Action,
    long ActorId,
    string? ActorName,
    string FromStatus,
    string ToStatus,
    string? Comment,
    string? LeadershipInstruction,
    long? AssignedOrgNodeId,
    string? SignatureHash,
    DateTimeOffset? CreatedDate
);

public record DocumentDetailDto(
    long Id,
    string? DraftCode,
    string Title,
    string? Summary,
    string? Content,
    string DocumentTypeCd,
    string? DocumentTypeName,
    long? IssuingOrgNodeId,
    string? IssuingOrgName,
    long DrafterId,
    string? DrafterName,
    long? SignerId,
    string? SignerName,
    int CurrentVersion,
    string SecurityLevel,
    string UrgencyLevel,
    string Status,
    string? OfficialNumber,
    DateTimeOffset? SubmittedAt,
    DateTimeOffset? IssueDate,
    DateTimeOffset? EffectiveDate,
    string? OfficialHash,
    string? PrimaryFilePath,
    string? OfficialFilePath,
    long? DocumentBookId,
    DateTimeOffset? CreatedDate,
    DateTimeOffset? UpdatedDate,
    List<DocumentAttachmentDto> Attachments,
    List<DocumentVersionDto> Versions,
    List<DocumentWorkflowLogDto> WorkflowLogs
);

public static class DocumentMapper
{
    public static async Task<List<DocumentDto>> ToDtosAsync(EOfficeDbContext db, List<Document> docs, CancellationToken ct)
    {
        if (docs.Count == 0) return new List<DocumentDto>();

        var userIds = docs.SelectMany(d => new[] { d.DrafterId, d.SignerId ?? 0 }).Where(x => x > 0).Distinct().ToList();
        var orgIds = docs.Select(d => d.IssuingOrgNodeId ?? d.IssuingOrgId ?? 0).Where(x => x > 0).Distinct().ToList();

        var users = await db.UserLogins.Include(u => u.UserInfo).Where(u => userIds.Contains(u.Id)).ToDictionaryAsync(u => u.Id, ct);
        var orgs = await db.OrgNodes.Where(o => orgIds.Contains(o.Id)).ToDictionaryAsync(o => o.Id, o => o.NameVn, ct);
        var docTypes = await db.DictionaryItems.Where(d => !d.DeleteFlg && d.GroupCd == "DOCUMENT_TYPE").ToDictionaryAsync(d => d.ItemCd, d => d.NameVn, ct);

        return docs.Select(d =>
        {
            var orgId = d.IssuingOrgNodeId ?? d.IssuingOrgId;
            users.TryGetValue(d.DrafterId, out var drafter);
            UserLogin? signer = null;
            if (d.SignerId.HasValue) users.TryGetValue(d.SignerId.Value, out signer);
            string? orgName = orgId.HasValue && orgs.TryGetValue(orgId.Value, out var on) ? on : null;
            docTypes.TryGetValue(d.DocumentTypeCd, out var typeName);

            return new DocumentDto(
                d.Id,
                d.DraftCode,
                d.Title,
                d.Summary,
                d.Content,
                d.DocumentTypeCd,
                typeName ?? d.DocumentTypeCd,
                orgId,
                orgName,
                d.DrafterId,
                drafter?.UserInfo?.FullName ?? drafter?.Username,
                d.SignerId,
                signer?.UserInfo?.FullName ?? signer?.Username,
                d.CurrentVersion,
                d.SecurityLevel,
                d.UrgencyLevel,
                d.Status,
                d.OfficialNumber,
                d.SubmittedAt,
                d.IssueDate,
                d.EffectiveDate,
                d.OfficialHash,
                d.PrimaryFilePath,
                d.OfficialFilePath,
                d.DocumentBookId,
                d.CreatedDate,
                d.UpdatedDate
            );
        }).ToList();
    }

    public static async Task<DocumentDetailDto> ToDetailAsync(EOfficeDbContext db, Document doc, CancellationToken ct)
    {
        var dto = (await ToDtosAsync(db, new List<Document> { doc }, ct))[0];

        var attachments = await db.DocumentAttachments
            .Where(a => a.DocumentId == doc.Id && !a.DeleteFlg)
            .OrderByDescending(a => a.IsMainDocument).ThenByDescending(a => a.CreatedDate)
            .Select(a => new DocumentAttachmentDto(
                a.Id, a.DocumentId, a.DocumentVersionId, a.OriginalFileName, a.FileExtension,
                a.MimeType, a.FileSizeBytes, a.Sha256Checksum, a.IsMainDocument, a.UploadedByUserId, a.CreatedDate
            ))
            .ToListAsync(ct);

        var versions = await db.DocumentVersions
            .Where(v => v.DocumentId == doc.Id && !v.DeleteFlg)
            .OrderByDescending(v => v.VersionNumber)
            .Select(v => new DocumentVersionDto(
                v.Id, v.DocumentId, v.VersionNumber, v.Title, v.Summary, v.Content, v.ChangeSummary, v.CreatedByUserId, v.CreatedDate
            ))
            .ToListAsync(ct);

        var logsRaw = await db.DocumentWorkflowLogs
            .Where(l => l.DocumentId == doc.Id && !l.DeleteFlg)
            .OrderBy(l => l.CreatedDate)
            .ToListAsync(ct);

        var actorIds = logsRaw.Select(l => l.ActorId).Distinct().ToList();
        var actors = await db.UserLogins.Include(u => u.UserInfo).Where(u => actorIds.Contains(u.Id)).ToDictionaryAsync(u => u.Id, ct);

        var logs = logsRaw.Select(l =>
        {
            actors.TryGetValue(l.ActorId, out var actor);
            return new DocumentWorkflowLogDto(
                l.Id, l.DocumentId, l.Action, l.ActorId, actor?.UserInfo?.FullName ?? actor?.Username,
                l.FromStatus, l.ToStatus, l.Comment, l.LeadershipInstruction, l.AssignedOrgNodeId, l.SignatureHash, l.CreatedDate
            );
        }).ToList();

        return new DocumentDetailDto(
            dto.Id, dto.DraftCode, dto.Title, dto.Summary, dto.Content, dto.DocumentTypeCd, dto.DocumentTypeName,
            dto.IssuingOrgNodeId, dto.IssuingOrgName, dto.DrafterId, dto.DrafterName, dto.SignerId, dto.SignerName,
            dto.CurrentVersion, dto.SecurityLevel, dto.UrgencyLevel, dto.Status, dto.OfficialNumber,
            dto.SubmittedAt, dto.IssueDate, dto.EffectiveDate, dto.OfficialHash, dto.PrimaryFilePath, dto.OfficialFilePath,
            dto.DocumentBookId, dto.CreatedDate, dto.UpdatedDate,
            attachments, versions, logs
        );
    }
}
