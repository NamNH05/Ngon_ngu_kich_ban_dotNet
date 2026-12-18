using System.Security.Cryptography;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using EOffice.Api.Common;
using EOffice.Api.Data;
using EOffice.Api.Services;

namespace EOffice.Api.Controllers;

[ApiController]
[Route("api/v1/documents")]
[Authorize]
public class DocumentController : ControllerBase
{
    private readonly EOfficeDbContext _db;
    private readonly CurrentUserService _currentUser;
    private readonly string _storageBasePath;

    public DocumentController(EOfficeDbContext db, CurrentUserService currentUser, IConfiguration config)
    {
        _db = db;
        _currentUser = currentUser;
        _storageBasePath = config["Storage:BasePath"] ?? "./uploads";
    }

    public record IssuingOrgOptionDto(long Id, string Code, string NameVn, string TypeCd);
    public record DraftOptionsDto(List<IssuingOrgOptionDto> IssuingOrgs, bool IssuingOrgRequired, bool AdminSimulationEnabled);

    public record DocumentCreateRequest(
        string Title,
        string? Summary,
        string? Content,
        string DocumentTypeCd,
        long? IssuingOrgNodeId,
        string? SecurityLevel,
        string? UrgencyLevel
    );

    public record DocumentUpdateRequest(
        string? Title,
        string? Summary,
        string? Content,
        string? DocumentTypeCd,
        long? IssuingOrgNodeId,
        string? SecurityLevel,
        string? UrgencyLevel,
        string? ChangeSummary,
        bool? SaveNewVersion
    );

    public record VersionCompareDto(
        int FromVersion,
        int ToVersion,
        DocumentVersionDto? From,
        DocumentVersionDto? To,
        bool TitleChanged,
        bool SummaryChanged,
        bool ContentChanged
    );

    public record EligibleApproverDto(long UserId, string Username, string FullName, string Role, string? PositionCd, long? OrgNodeId, string? OrgNodeName);
    public record SubmissionRouteOptionDto(string Route, string NextStatus, List<EligibleApproverDto> Approvers);
    public record SubmissionOptionsDto(string SelectionMode, List<SubmissionRouteOptionDto> Routes);
    public record SubmitApprovalRequest(long? ApproverUserId, string? Route, string? SubmitNote);
    public record RecallApprovalRequest(string? RecallReason);

    [HttpGet("draft-options")]
    public async Task<ActionResult<BaseResponse<DraftOptionsDto>>> DraftOptions(CancellationToken ct)
    {
        var orgs = await _db.OrgNodes
            .Where(o => !o.DeleteFlg)
            .OrderBy(o => o.OrgOrder ?? 999).ThenBy(o => o.Id)
            .Select(o => new IssuingOrgOptionDto(o.Id, o.Code, o.NameVn, o.TypeCd))
            .ToListAsync(ct);

        return Ok(BaseResponse<DraftOptionsDto>.Ok(new DraftOptionsDto(orgs, false, _currentUser.IsAdmin)));
    }

    [HttpGet("drafts")]
    public async Task<ActionResult<BaseResponse<PageResponse<DocumentDto>>>> Drafts(
        [FromQuery] string? keyword,
        [FromQuery] string? status,
        [FromQuery] long? orgNodeId,
        [FromQuery] int page = 0,
        [FromQuery] int size = 20,
        CancellationToken ct = default)
    {
        var p = Math.Max(0, page);
        var s = Math.Clamp(size, 1, 100);
        var userId = _currentUser.RequireUserId();

        var query = _db.Documents.Where(d => !d.DeleteFlg);
        if (!_currentUser.IsAdmin)
        {
            query = query.Where(d => d.DrafterId == userId);
        }
        if (!string.IsNullOrWhiteSpace(status))
        {
            query = query.Where(d => d.Status == status.Trim());
        }
        if (orgNodeId.HasValue)
        {
            query = query.Where(d => d.IssuingOrgNodeId == orgNodeId.Value || d.IssuingOrgId == orgNodeId.Value);
        }
        if (!string.IsNullOrWhiteSpace(keyword))
        {
            var kw = keyword.Trim().ToLower();
            query = query.Where(d => d.Title.ToLower().Contains(kw) || (d.DraftCode != null && d.DraftCode.ToLower().Contains(kw)) || (d.OfficialNumber != null && d.OfficialNumber.ToLower().Contains(kw)));
        }

        var total = await query.LongCountAsync(ct);
        var docs = await query.OrderByDescending(d => d.UpdatedDate ?? d.CreatedDate).Skip(p * s).Take(s).ToListAsync(ct);
        var dtos = await DocumentMapper.ToDtosAsync(_db, docs, ct);

        return Ok(BaseResponse<PageResponse<DocumentDto>>.Ok(PageResponse<DocumentDto>.From(dtos, p, s, total)));
    }

    [HttpPost("drafts")]
    public async Task<ActionResult<BaseResponse<DocumentDto>>> CreateDraft([FromBody] DocumentCreateRequest req, CancellationToken ct)
    {
        if (string.IsNullOrWhiteSpace(req.Title) || string.IsNullOrWhiteSpace(req.DocumentTypeCd))
            throw new BusinessException(ErrorCodes.ValidationError, "Tiêu đề và loại văn bản là bắt buộc");

        var userId = _currentUser.RequireUserId();
        var sec = string.IsNullOrWhiteSpace(req.SecurityLevel) ? "NORMAL" : req.SecurityLevel.Trim().ToUpperInvariant();
        var urg = string.IsNullOrWhiteSpace(req.UrgencyLevel) ? "NORMAL" : req.UrgencyLevel.Trim().ToUpperInvariant();

        var doc = new Document
        {
            DraftCode = $"DR-{DateTime.UtcNow:yyyyMMdd}-{Random.Shared.Next(1000, 9999)}",
            Title = req.Title.Trim(),
            Summary = req.Summary?.Trim() ?? string.Empty,
            Content = req.Content,
            DocumentTypeCd = req.DocumentTypeCd.Trim().ToUpperInvariant(),
            IssuingOrgNodeId = req.IssuingOrgNodeId,
            IssuingOrgId = req.IssuingOrgNodeId,
            DrafterId = userId,
            CurrentVersion = 1,
            SecurityLevel = sec,
            SecurityLevelCd = sec,
            UrgencyLevel = urg,
            UrgencyLevelCd = urg,
            Status = "DRAFT",
            DeleteFlg = false,
            CreatedBy = _currentUser.Username,
            CreatedDate = DateTimeOffset.UtcNow,
            UpdatedDate = DateTimeOffset.UtcNow
        };
        _db.Documents.Add(doc);
        await _db.SaveChangesAsync(ct);

        _db.DocumentVersions.Add(new DocumentVersion
        {
            DocumentId = doc.Id,
            VersionNumber = 1,
            Title = doc.Title,
            Summary = doc.Summary ?? string.Empty,
            Content = doc.Content,
            ChangeSummary = "Khởi tạo bản thảo",
            CreatedByUserId = userId,
            DeleteFlg = false,
            CreatedBy = _currentUser.Username,
            CreatedDate = DateTimeOffset.UtcNow
        });
        await _db.SaveChangesAsync(ct);

        var dtos = await DocumentMapper.ToDtosAsync(_db, new List<Document> { doc }, ct);
        return Ok(BaseResponse<DocumentDto>.Ok(dtos[0], "Tạo dự thảo thành công"));
    }

    [HttpGet("{id:long}")]
    [HttpGet("{id:long}/details")]
    public async Task<ActionResult<BaseResponse<DocumentDetailDto>>> GetById(long id, CancellationToken ct)
    {
        var doc = await _db.Documents.FirstOrDefaultAsync(d => d.Id == id && !d.DeleteFlg, ct)
            ?? throw new BusinessException(ErrorCodes.DocumentNotFound);
        var detail = await DocumentMapper.ToDetailAsync(_db, doc, ct);
        return Ok(BaseResponse<DocumentDetailDto>.Ok(detail));
    }

    [HttpPut("{id:long}")]
    public async Task<ActionResult<BaseResponse<DocumentDto>>> Update(long id, [FromBody] DocumentUpdateRequest req, CancellationToken ct)
    {
        var doc = await _db.Documents.FirstOrDefaultAsync(d => d.Id == id && !d.DeleteFlg, ct)
            ?? throw new BusinessException(ErrorCodes.DocumentNotFound);

        if (!string.IsNullOrWhiteSpace(req.Title)) doc.Title = req.Title.Trim();
        if (req.Summary != null) doc.Summary = req.Summary.Trim();
        if (req.Content != null) doc.Content = req.Content;
        if (!string.IsNullOrWhiteSpace(req.DocumentTypeCd)) doc.DocumentTypeCd = req.DocumentTypeCd.Trim().ToUpperInvariant();
        if (req.IssuingOrgNodeId.HasValue)
        {
            doc.IssuingOrgNodeId = req.IssuingOrgNodeId;
            doc.IssuingOrgId = req.IssuingOrgNodeId;
        }
        if (!string.IsNullOrWhiteSpace(req.SecurityLevel))
        {
            doc.SecurityLevel = req.SecurityLevel.Trim().ToUpperInvariant();
            doc.SecurityLevelCd = doc.SecurityLevel;
        }
        if (!string.IsNullOrWhiteSpace(req.UrgencyLevel))
        {
            doc.UrgencyLevel = req.UrgencyLevel.Trim().ToUpperInvariant();
            doc.UrgencyLevelCd = doc.UrgencyLevel;
        }

        if (req.SaveNewVersion == true)
        {
            doc.CurrentVersion += 1;
            _db.DocumentVersions.Add(new DocumentVersion
            {
                DocumentId = doc.Id,
                VersionNumber = doc.CurrentVersion,
                Title = doc.Title,
                Summary = doc.Summary ?? string.Empty,
                Content = doc.Content,
                ChangeSummary = req.ChangeSummary ?? $"Cập nhật phiên bản {doc.CurrentVersion}",
                CreatedByUserId = _currentUser.RequireUserId(),
                DeleteFlg = false,
                CreatedBy = _currentUser.Username,
                CreatedDate = DateTimeOffset.UtcNow
            });
        }

        doc.UpdatedBy = _currentUser.Username;
        doc.UpdatedDate = DateTimeOffset.UtcNow;
        await _db.SaveChangesAsync(ct);

        var dtos = await DocumentMapper.ToDtosAsync(_db, new List<Document> { doc }, ct);
        return Ok(BaseResponse<DocumentDto>.Ok(dtos[0], "Cập nhật văn bản thành công"));
    }

    [HttpDelete("{id:long}")]
    public async Task<ActionResult<BaseResponse<object>>> Delete(long id, CancellationToken ct)
    {
        var doc = await _db.Documents.FirstOrDefaultAsync(d => d.Id == id && !d.DeleteFlg, ct)
            ?? throw new BusinessException(ErrorCodes.DocumentNotFound);
        doc.DeleteFlg = true;
        doc.UpdatedBy = _currentUser.Username;
        doc.UpdatedDate = DateTimeOffset.UtcNow;
        await _db.SaveChangesAsync(ct);
        return Ok(BaseResponse<object>.Ok(null, "Xóa văn bản thành công"));
    }

    [HttpGet("{id:long}/versions")]
    public async Task<ActionResult<BaseResponse<List<DocumentVersionDto>>>> Versions(long id, CancellationToken ct)
    {
        var versions = await _db.DocumentVersions
            .Where(v => v.DocumentId == id && !v.DeleteFlg)
            .OrderByDescending(v => v.VersionNumber)
            .Select(v => new DocumentVersionDto(
                v.Id, v.DocumentId, v.VersionNumber, v.Title, v.Summary, v.Content, v.ChangeSummary, v.CreatedByUserId, v.CreatedDate
            ))
            .ToListAsync(ct);
        return Ok(BaseResponse<List<DocumentVersionDto>>.Ok(versions));
    }

    [HttpGet("{id:long}/versions/compare")]
    public async Task<ActionResult<BaseResponse<VersionCompareDto>>> CompareVersions(
        long id, [FromQuery] int fromVersion, [FromQuery] int toVersion, CancellationToken ct)
    {
        var from = await _db.DocumentVersions.FirstOrDefaultAsync(v => v.DocumentId == id && v.VersionNumber == fromVersion && !v.DeleteFlg, ct);
        var to = await _db.DocumentVersions.FirstOrDefaultAsync(v => v.DocumentId == id && v.VersionNumber == toVersion && !v.DeleteFlg, ct);
        if (from == null || to == null) throw new BusinessException(ErrorCodes.DocumentVersionNotFound);

        var fromDto = new DocumentVersionDto(from.Id, from.DocumentId, from.VersionNumber, from.Title, from.Summary, from.Content, from.ChangeSummary, from.CreatedByUserId, from.CreatedDate);
        var toDto = new DocumentVersionDto(to.Id, to.DocumentId, to.VersionNumber, to.Title, to.Summary, to.Content, to.ChangeSummary, to.CreatedByUserId, to.CreatedDate);

        return Ok(BaseResponse<VersionCompareDto>.Ok(new VersionCompareDto(
            fromVersion, toVersion, fromDto, toDto,
            from.Title != to.Title, from.Summary != to.Summary, from.Content != to.Content
        )));
    }

    [HttpPost("{id:long}/versions/{versionNumber:int}/restore")]
    public async Task<ActionResult<BaseResponse<DocumentDto>>> RestoreVersion(long id, int versionNumber, CancellationToken ct)
    {
        var doc = await _db.Documents.FirstOrDefaultAsync(d => d.Id == id && !d.DeleteFlg, ct)
            ?? throw new BusinessException(ErrorCodes.DocumentNotFound);
        var ver = await _db.DocumentVersions.FirstOrDefaultAsync(v => v.DocumentId == id && v.VersionNumber == versionNumber && !v.DeleteFlg, ct)
            ?? throw new BusinessException(ErrorCodes.DocumentVersionNotFound);

        doc.Title = ver.Title;
        doc.Summary = ver.Summary;
        doc.Content = ver.Content;
        doc.CurrentVersion += 1;
        doc.UpdatedBy = _currentUser.Username;
        doc.UpdatedDate = DateTimeOffset.UtcNow;

        _db.DocumentVersions.Add(new DocumentVersion
        {
            DocumentId = doc.Id,
            VersionNumber = doc.CurrentVersion,
            Title = doc.Title,
            Summary = doc.Summary ?? string.Empty,
            Content = doc.Content,
            ChangeSummary = $"Khôi phục từ phiên bản {versionNumber}",
            CreatedByUserId = _currentUser.RequireUserId(),
            DeleteFlg = false,
            CreatedBy = _currentUser.Username,
            CreatedDate = DateTimeOffset.UtcNow
        });

        await _db.SaveChangesAsync(ct);
        var dtos = await DocumentMapper.ToDtosAsync(_db, new List<Document> { doc }, ct);
        return Ok(BaseResponse<DocumentDto>.Ok(dtos[0], "Khôi phục phiên bản thành công"));
    }

    [HttpPost("{id:long}/attachments")]
    [RequestSizeLimit(26_214_400)]
    public async Task<ActionResult<BaseResponse<DocumentAttachmentDto>>> UploadAttachment(
        long id, IFormFile file, [FromForm] string? isMain = "false", CancellationToken ct = default)
    {
        var doc = await _db.Documents.FirstOrDefaultAsync(d => d.Id == id && !d.DeleteFlg, ct)
            ?? throw new BusinessException(ErrorCodes.DocumentNotFound);
        if (file == null || file.Length == 0)
            throw new BusinessException(ErrorCodes.BadRequest, "File không hợp lệ");

        var ext = Path.GetExtension(file.FileName).TrimStart('.').ToLowerInvariant();
        if (ext is not ("pdf" or "docx"))
            throw new BusinessException(ErrorCodes.FileInvalidFormat);

        var dir = Path.Combine(_storageBasePath, "documents", id.ToString());
        Directory.CreateDirectory(dir);
        var storageName = $"{Guid.NewGuid():N}.{ext}";
        var fullPath = Path.Combine(dir, storageName);

        await using (var fs = System.IO.File.Create(fullPath))
        {
            await file.CopyToAsync(fs, ct);
        }
        string sha256;
        await using (var rs = System.IO.File.OpenRead(fullPath))
        {
            sha256 = Convert.ToHexString(await SHA256.HashDataAsync(rs, ct)).ToLowerInvariant();
        }

        var isMainBool = string.Equals(isMain, "true", StringComparison.OrdinalIgnoreCase);
        if (isMainBool)
        {
            var prevMains = await _db.DocumentAttachments.Where(a => a.DocumentId == id && a.IsMainDocument && !a.DeleteFlg).ToListAsync(ct);
            foreach (var pm in prevMains) pm.IsMainDocument = false;
            doc.PrimaryFilePath = fullPath;
        }

        var att = new DocumentAttachment
        {
            DocumentId = id,
            OriginalFileName = file.FileName,
            StorageFileName = storageName,
            StoragePath = fullPath,
            FileExtension = ext,
            MimeType = file.ContentType ?? (ext == "pdf" ? "application/pdf" : "application/vnd.openxmlformats-officedocument.wordprocessingml.document"),
            FileSizeBytes = file.Length,
            Sha256Checksum = sha256,
            IsMainDocument = isMainBool,
            UploadedByUserId = _currentUser.RequireUserId(),
            DeleteFlg = false,
            CreatedBy = _currentUser.Username,
            CreatedDate = DateTimeOffset.UtcNow
        };
        _db.DocumentAttachments.Add(att);
        await _db.SaveChangesAsync(ct);

        return Ok(BaseResponse<DocumentAttachmentDto>.Ok(new DocumentAttachmentDto(
            att.Id, att.DocumentId, att.DocumentVersionId, att.OriginalFileName, att.FileExtension,
            att.MimeType, att.FileSizeBytes, att.Sha256Checksum, att.IsMainDocument, att.UploadedByUserId, att.CreatedDate
        ), "Tải tệp đính kèm thành công"));
    }

    [HttpGet("{id:long}/attachments/{attachmentId:long}/download")]
    public async Task<IActionResult> DownloadAttachment(long id, long attachmentId, CancellationToken ct)
    {
        var att = await _db.DocumentAttachments
            .FirstOrDefaultAsync(a => a.Id == attachmentId && a.DocumentId == id && !a.DeleteFlg, ct)
            ?? throw new BusinessException(ErrorCodes.DocumentAttachmentNotFound);

        if (!System.IO.File.Exists(att.StoragePath))
            throw new BusinessException(ErrorCodes.DocumentAttachmentNotFound, "File vật lý không tồn tại");

        var bytes = await System.IO.File.ReadAllBytesAsync(att.StoragePath, ct);
        return File(bytes, att.MimeType, att.OriginalFileName);
    }

    [HttpDelete("{id:long}/attachments/{attachmentId:long}")]
    public async Task<ActionResult<BaseResponse<object>>> DeleteAttachment(long id, long attachmentId, CancellationToken ct)
    {
        var att = await _db.DocumentAttachments
            .FirstOrDefaultAsync(a => a.Id == attachmentId && a.DocumentId == id && !a.DeleteFlg, ct)
            ?? throw new BusinessException(ErrorCodes.DocumentAttachmentNotFound);
        att.DeleteFlg = true;
        att.UpdatedBy = _currentUser.Username;
        att.UpdatedDate = DateTimeOffset.UtcNow;
        await _db.SaveChangesAsync(ct);
        return Ok(BaseResponse<object>.Ok(null, "Xóa tệp đính kèm thành công"));
    }

    [HttpGet("{id:long}/files/primary")]
    public async Task<IActionResult> DownloadPrimaryFile(long id, CancellationToken ct)
    {
        var doc = await _db.Documents.FirstOrDefaultAsync(d => d.Id == id && !d.DeleteFlg, ct)
            ?? throw new BusinessException(ErrorCodes.DocumentNotFound);

        var path = doc.PrimaryFilePath;
        if (string.IsNullOrWhiteSpace(path) || !System.IO.File.Exists(path))
        {
            var att = await _db.DocumentAttachments
                .Where(a => a.DocumentId == id && !a.DeleteFlg)
                .OrderByDescending(a => a.IsMainDocument).ThenByDescending(a => a.CreatedDate)
                .FirstOrDefaultAsync(ct);
            if (att != null && System.IO.File.Exists(att.StoragePath))
            {
                var bytes = await System.IO.File.ReadAllBytesAsync(att.StoragePath, ct);
                return File(bytes, att.MimeType, att.OriginalFileName);
            }
            throw new BusinessException(ErrorCodes.DocumentPdfNotFound);
        }

        var fileBytes = await System.IO.File.ReadAllBytesAsync(path, ct);
        return File(fileBytes, "application/pdf", Path.GetFileName(path));
    }

    [HttpGet("{id:long}/files/official")]
    [HttpGet("{id:long}/download")]
    public async Task<IActionResult> DownloadOfficialFile(long id, CancellationToken ct)
    {
        var doc = await _db.Documents.FirstOrDefaultAsync(d => d.Id == id && !d.DeleteFlg, ct)
            ?? throw new BusinessException(ErrorCodes.DocumentNotFound);

        var path = !string.IsNullOrWhiteSpace(doc.OfficialFilePath) && System.IO.File.Exists(doc.OfficialFilePath)
            ? doc.OfficialFilePath
            : doc.PrimaryFilePath;

        if (string.IsNullOrWhiteSpace(path) || !System.IO.File.Exists(path))
        {
            return await DownloadPrimaryFile(id, ct);
        }

        var fileBytes = await System.IO.File.ReadAllBytesAsync(path, ct);
        return File(fileBytes, "application/pdf", Path.GetFileName(path));
    }

    [HttpGet("{id:long}/eligible-approvers")]
    public async Task<ActionResult<BaseResponse<List<EligibleApproverDto>>>> EligibleApprovers(long id, CancellationToken ct)
    {
        var approvers = await GetApproversAsync(new[] { "REVIEWER", "LEADER", "ADMIN", "SYSTEM_ADMIN" }, ct);
        return Ok(BaseResponse<List<EligibleApproverDto>>.Ok(approvers));
    }

    [HttpGet("{id:long}/submission-options")]
    public async Task<ActionResult<BaseResponse<SubmissionOptionsDto>>> SubmissionOptions(long id, CancellationToken ct)
    {
        var reviewers = await GetApproversAsync(new[] { "REVIEWER", "LEADER", "ADMIN", "SYSTEM_ADMIN" }, ct);
        var leaders = await GetApproversAsync(new[] { "LEADER", "ADMIN", "SYSTEM_ADMIN" }, ct);
        var clerks = await GetApproversAsync(new[] { "CLERK", "ADMIN", "SYSTEM_ADMIN" }, ct);

        var routes = new List<SubmissionRouteOptionDto>
        {
            new("REVIEW", "PENDING_REVIEW", reviewers),
            new("LEADER_APPROVAL", "PENDING_SIGN", leaders),
            new("CLERK_QUEUE", "PENDING_PUBLISH", clerks)
        };

        return Ok(BaseResponse<SubmissionOptionsDto>.Ok(new SubmissionOptionsDto("SELECT", routes)));
    }

    [HttpPost("{id:long}/submit-approval")]
    public async Task<ActionResult<BaseResponse<DocumentDto>>> SubmitApproval(long id, [FromBody] SubmitApprovalRequest req, CancellationToken ct)
    {
        var doc = await _db.Documents.FirstOrDefaultAsync(d => d.Id == id && !d.DeleteFlg, ct)
            ?? throw new BusinessException(ErrorCodes.DocumentNotFound);

        var fromStatus = doc.Status;
        var nextStatus = req.Route?.ToUpperInvariant() switch
        {
            "LEADER_APPROVAL" => "PENDING_SIGN",
            "CLERK_QUEUE" => "PENDING_PUBLISH",
            _ => "PENDING_REVIEW"
        };

        doc.Status = nextStatus;
        doc.SubmittedAt = DateTimeOffset.UtcNow;
        doc.UpdatedBy = _currentUser.Username;
        doc.UpdatedDate = DateTimeOffset.UtcNow;

        var approverId = req.ApproverUserId ?? _currentUser.RequireUserId();
        var approvalReq = new DocumentApprovalRequest
        {
            DocumentId = doc.Id,
            SenderUserId = _currentUser.RequireUserId(),
            ApproverUserId = approverId,
            Status = "PENDING",
            SubmitNote = req.SubmitNote,
            SubmittedAt = DateTimeOffset.UtcNow,
            DeleteFlg = false,
            CreatedBy = _currentUser.Username,
            CreatedDate = DateTimeOffset.UtcNow
        };
        _db.DocumentApprovalRequests.Add(approvalReq);
        await _db.SaveChangesAsync(ct);

        _db.DocumentWorkflowLogs.Add(new DocumentWorkflowLog
        {
            DocumentId = doc.Id,
            Action = "SUBMIT",
            ActorId = _currentUser.RequireUserId(),
            FromStatus = fromStatus,
            ToStatus = nextStatus,
            Comment = req.SubmitNote,
            ApprovalRequestId = approvalReq.Id,
            DeleteFlg = false,
            CreatedBy = _currentUser.Username,
            CreatedDate = DateTimeOffset.UtcNow
        });
        await _db.SaveChangesAsync(ct);

        var dtos = await DocumentMapper.ToDtosAsync(_db, new List<Document> { doc }, ct);
        return Ok(BaseResponse<DocumentDto>.Ok(dtos[0], "Trình duyệt văn bản thành công"));
    }

    [HttpPost("{id:long}/recall-approval")]
    public async Task<ActionResult<BaseResponse<DocumentDto>>> RecallApproval(long id, [FromBody] RecallApprovalRequest? req, CancellationToken ct)
    {
        var doc = await _db.Documents.FirstOrDefaultAsync(d => d.Id == id && !d.DeleteFlg, ct)
            ?? throw new BusinessException(ErrorCodes.DocumentNotFound);

        var fromStatus = doc.Status;
        doc.Status = "DRAFT";
        doc.UpdatedBy = _currentUser.Username;
        doc.UpdatedDate = DateTimeOffset.UtcNow;

        _db.DocumentWorkflowLogs.Add(new DocumentWorkflowLog
        {
            DocumentId = doc.Id,
            Action = "RECALL",
            ActorId = _currentUser.RequireUserId(),
            FromStatus = fromStatus,
            ToStatus = "DRAFT",
            Comment = req?.RecallReason,
            DeleteFlg = false,
            CreatedBy = _currentUser.Username,
            CreatedDate = DateTimeOffset.UtcNow
        });
        await _db.SaveChangesAsync(ct);

        var dtos = await DocumentMapper.ToDtosAsync(_db, new List<Document> { doc }, ct);
        return Ok(BaseResponse<DocumentDto>.Ok(dtos[0], "Thu hồi văn bản thành công"));
    }

    private async Task<List<EligibleApproverDto>> GetApproversAsync(string[] roles, CancellationToken ct)
    {
        var users = await _db.UserLogins
            .Include(u => u.UserInfo)
            .Where(u => !u.DeleteFlg && u.UserStatusCd == "ACTIVE" && roles.Contains(u.Role))
            .OrderBy(u => u.Id)
            .ToListAsync(ct);

        return users.Select(u => new EligibleApproverDto(
            u.Id,
            u.Username,
            u.UserInfo?.FullName ?? u.Username,
            u.Role,
            null,
            null,
            null
        )).ToList();
    }
}
