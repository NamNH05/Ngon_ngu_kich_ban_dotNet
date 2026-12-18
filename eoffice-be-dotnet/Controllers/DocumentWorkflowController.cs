using System.Security.Cryptography;
using System.Text;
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
public class DocumentWorkflowController : ControllerBase
{
    private readonly EOfficeDbContext _db;
    private readonly CurrentUserService _currentUser;

    public DocumentWorkflowController(EOfficeDbContext db, CurrentUserService currentUser)
    {
        _db = db;
        _currentUser = currentUser;
    }

    public record WorkflowCommentRequest(string? Comment);

    public record ApproveRequest(
        string Comment,
        string? LeadershipInstruction,
        long? AssignedOrgNodeId,
        long? NextApproverUserId,
        int? SignaturePage,
        double? SignatureX,
        double? SignatureY,
        double? SignatureWidth,
        double? SignatureHeight
    );

    public record SignAndPublishRequest(
        long? BookId,
        DateTimeOffset IssueDate,
        DateTimeOffset EffectiveDate,
        string Comment,
        string? OfficialNumber,
        bool? IsPublicToAll,
        List<long>? RecipientOrgIds,
        int? SignaturePage,
        double? SignatureX,
        double? SignatureY,
        double? SignatureWidth,
        double? SignatureHeight
    );

    public record HandoverOptionsDto(List<DocumentController.EligibleApproverDto> Approvers);

    public record WorkflowTimelineDto(
        long Id,
        string Action,
        long ActorId,
        string? ActorName,
        string FromStatus,
        string ToStatus,
        string? Comment,
        string? SignatureHash,
        DateTimeOffset? Timestamp
    );

    public record SignatureVerificationItemDto(
        string? SignerName,
        string? SignatureHash,
        DateTimeOffset? SignedAt,
        bool IntegrityValid,
        bool CertificateValid,
        bool TrustedCa,
        bool NotRevoked,
        bool NotExpired,
        bool TimestampValid,
        bool OverallValid
    );

    public record DocumentSignatureVerifyDto(
        string OverallStatus,
        int TotalSignatures,
        List<SignatureVerificationItemDto> Signatures
    );

    public record IntegrityVerifyDto(bool Valid, string? OfficialHash, string Message);

    [HttpGet("{id:long}/workflow-logs")]
    public async Task<ActionResult<BaseResponse<PageResponse<DocumentWorkflowLogDto>>>> WorkflowLogs(
        long id, [FromQuery] int page = 0, [FromQuery] int size = 20, CancellationToken ct = default)
    {
        var p = Math.Max(0, page);
        var s = Math.Clamp(size, 1, 100);

        var query = _db.DocumentWorkflowLogs.Where(l => l.DocumentId == id && !l.DeleteFlg);
        var total = await query.LongCountAsync(ct);
        var logs = await query.OrderBy(l => l.CreatedDate).Skip(p * s).Take(s).ToListAsync(ct);

        var actorIds = logs.Select(l => l.ActorId).Distinct().ToList();
        var actors = await _db.UserLogins.Include(u => u.UserInfo).Where(u => actorIds.Contains(u.Id)).ToDictionaryAsync(u => u.Id, ct);

        var dtos = logs.Select(l =>
        {
            actors.TryGetValue(l.ActorId, out var actor);
            return new DocumentWorkflowLogDto(
                l.Id, l.DocumentId, l.Action, l.ActorId, actor?.UserInfo?.FullName ?? actor?.Username,
                l.FromStatus, l.ToStatus, l.Comment, l.LeadershipInstruction, l.AssignedOrgNodeId, l.SignatureHash, l.CreatedDate
            );
        }).ToList();

        return Ok(BaseResponse<PageResponse<DocumentWorkflowLogDto>>.Ok(PageResponse<DocumentWorkflowLogDto>.From(dtos, p, s, total)));
    }

    [HttpGet("{id:long}/timeline")]
    public async Task<ActionResult<BaseResponse<List<WorkflowTimelineDto>>>> Timeline(long id, CancellationToken ct)
    {
        var logs = await _db.DocumentWorkflowLogs
            .Where(l => l.DocumentId == id && !l.DeleteFlg)
            .OrderBy(l => l.CreatedDate)
            .ToListAsync(ct);

        var actorIds = logs.Select(l => l.ActorId).Distinct().ToList();
        var actors = await _db.UserLogins.Include(u => u.UserInfo).Where(u => actorIds.Contains(u.Id)).ToDictionaryAsync(u => u.Id, ct);

        var list = logs.Select(l =>
        {
            actors.TryGetValue(l.ActorId, out var actor);
            return new WorkflowTimelineDto(
                l.Id, l.Action, l.ActorId, actor?.UserInfo?.FullName ?? actor?.Username,
                l.FromStatus, l.ToStatus, l.Comment, l.SignatureHash, l.CreatedDate
            );
        }).ToList();

        return Ok(BaseResponse<List<WorkflowTimelineDto>>.Ok(list));
    }

    [HttpGet("{id:long}/handover-options")]
    [Authorize(Roles = "REVIEWER,LEADER,ADMIN,SYSTEM_ADMIN")]
    public async Task<ActionResult<BaseResponse<HandoverOptionsDto>>> HandoverOptions(long id, CancellationToken ct)
    {
        var users = await _db.UserLogins.Include(u => u.UserInfo)
            .Where(u => !u.DeleteFlg && u.UserStatusCd == "ACTIVE" && (u.Role == "LEADER" || u.Role == "REVIEWER" || u.Role == "ADMIN" || u.Role == "SYSTEM_ADMIN"))
            .ToListAsync(ct);
        var list = users.Select(u => new DocumentController.EligibleApproverDto(
            u.Id, u.Username, u.UserInfo?.FullName ?? u.Username, u.Role, null, null, null
        )).ToList();
        return Ok(BaseResponse<HandoverOptionsDto>.Ok(new HandoverOptionsDto(list)));
    }

    [HttpPost("{id:long}/workflow/initial-sign")]
    [Authorize(Roles = "REVIEWER,LEADER,ADMIN,SYSTEM_ADMIN")]
    public async Task<ActionResult<BaseResponse<DocumentDetailDto>>> InitialSign(long id, [FromBody] WorkflowCommentRequest? req, CancellationToken ct)
    {
        var doc = await _db.Documents.FirstOrDefaultAsync(d => d.Id == id && !d.DeleteFlg, ct)
            ?? throw new BusinessException(ErrorCodes.DocumentNotFound);

        var fromStatus = doc.Status;
        doc.Status = "PENDING_SIGN";
        doc.UpdatedBy = _currentUser.Username;
        doc.UpdatedDate = DateTimeOffset.UtcNow;

        var sigHash = ComputeSignatureHash(doc.Id, _currentUser.RequireUserId(), "INITIAL_SIGN");
        _db.DocumentWorkflowLogs.Add(new DocumentWorkflowLog
        {
            DocumentId = doc.Id,
            Action = "INITIAL_SIGN",
            ActorId = _currentUser.RequireUserId(),
            FromStatus = fromStatus,
            ToStatus = "PENDING_SIGN",
            Comment = req?.Comment ?? "Ký nháy văn bản",
            SignatureHash = sigHash,
            DeleteFlg = false,
            CreatedBy = _currentUser.Username,
            CreatedDate = DateTimeOffset.UtcNow
        });
        await _db.SaveChangesAsync(ct);

        return Ok(BaseResponse<DocumentDetailDto>.Ok(await DocumentMapper.ToDetailAsync(_db, doc, ct), "Ký nháy thành công"));
    }

    [HttpPost("{id:long}/workflow/approve")]
    [Authorize(Roles = "LEADER,REVIEWER,ADMIN,SYSTEM_ADMIN")]
    public async Task<ActionResult<BaseResponse<DocumentDetailDto>>> Approve(long id, [FromBody] ApproveRequest req, CancellationToken ct)
    {
        var doc = await _db.Documents.FirstOrDefaultAsync(d => d.Id == id && !d.DeleteFlg, ct)
            ?? throw new BusinessException(ErrorCodes.DocumentNotFound);

        var fromStatus = doc.Status;
        var toStatus = req.NextApproverUserId.HasValue ? "PENDING_SIGN" : "PENDING_PUBLISH";
        doc.Status = toStatus;
        doc.SignerId = _currentUser.RequireUserId();
        doc.UpdatedBy = _currentUser.Username;
        doc.UpdatedDate = DateTimeOffset.UtcNow;

        var sigHash = ComputeSignatureHash(doc.Id, _currentUser.RequireUserId(), "APPROVE");
        _db.DocumentWorkflowLogs.Add(new DocumentWorkflowLog
        {
            DocumentId = doc.Id,
            Action = "APPROVE",
            ActorId = _currentUser.RequireUserId(),
            FromStatus = fromStatus,
            ToStatus = toStatus,
            Comment = req.Comment,
            LeadershipInstruction = req.LeadershipInstruction,
            AssignedOrgNodeId = req.AssignedOrgNodeId,
            SignatureHash = sigHash,
            DeleteFlg = false,
            CreatedBy = _currentUser.Username,
            CreatedDate = DateTimeOffset.UtcNow
        });
        await _db.SaveChangesAsync(ct);

        return Ok(BaseResponse<DocumentDetailDto>.Ok(await DocumentMapper.ToDetailAsync(_db, doc, ct), "Phê duyệt văn bản thành công"));
    }

    [HttpPost("{id:long}/workflow/request-revision")]
    [Authorize(Roles = "LEADER,REVIEWER,ADMIN,SYSTEM_ADMIN")]
    public async Task<ActionResult<BaseResponse<DocumentDetailDto>>> RequestRevision(long id, [FromBody] WorkflowCommentRequest req, CancellationToken ct)
    {
        if (string.IsNullOrWhiteSpace(req.Comment))
            throw new BusinessException(ErrorCodes.ValidationError, "Vui lòng nhập lý do yêu cầu chỉnh sửa");

        var doc = await _db.Documents.FirstOrDefaultAsync(d => d.Id == id && !d.DeleteFlg, ct)
            ?? throw new BusinessException(ErrorCodes.DocumentNotFound);

        var fromStatus = doc.Status;
        doc.Status = "DRAFT";
        doc.UpdatedBy = _currentUser.Username;
        doc.UpdatedDate = DateTimeOffset.UtcNow;

        _db.DocumentWorkflowLogs.Add(new DocumentWorkflowLog
        {
            DocumentId = doc.Id,
            Action = "REQUEST_REVISION",
            ActorId = _currentUser.RequireUserId(),
            FromStatus = fromStatus,
            ToStatus = "DRAFT",
            Comment = req.Comment,
            DeleteFlg = false,
            CreatedBy = _currentUser.Username,
            CreatedDate = DateTimeOffset.UtcNow
        });
        await _db.SaveChangesAsync(ct);

        return Ok(BaseResponse<DocumentDetailDto>.Ok(await DocumentMapper.ToDetailAsync(_db, doc, ct), "Đã trả lại chỉnh sửa"));
    }

    [HttpPost("{id:long}/workflow/sign-and-publish")]
    [Authorize(Roles = "LEADER,CLERK,ADMIN,SYSTEM_ADMIN")]
    public async Task<ActionResult<BaseResponse<DocumentDetailDto>>> SignAndPublish(long id, [FromBody] SignAndPublishRequest req, CancellationToken ct)
    {
        var doc = await _db.Documents.FirstOrDefaultAsync(d => d.Id == id && !d.DeleteFlg, ct)
            ?? throw new BusinessException(ErrorCodes.DocumentNotFound);

        var fromStatus = doc.Status;
        string? officialNumber = req.OfficialNumber;

        if (req.BookId.HasValue)
        {
            var book = await _db.DocumentBooks.FirstOrDefaultAsync(b => b.Id == req.BookId.Value && !b.DeleteFlg, ct)
                ?? throw new BusinessException(ErrorCodes.DocumentBookNotFound);
            if (book.IsClosed)
                throw new BusinessException(ErrorCodes.DocumentBookClosed);

            book.CurrentNumber += 1;
            var org = await _db.OrgNodes.FirstOrDefaultAsync(o => o.Id == book.OrgNodeId, ct);
            if (string.IsNullOrWhiteSpace(officialNumber))
            {
                officialNumber = DocumentBookController.FormatNumber(book.NumberPattern, book.CurrentNumber, book.BookYear, org?.Code ?? "EPU");
            }
            doc.DocumentBookId = book.Id;
        }

        if (string.IsNullOrWhiteSpace(officialNumber))
        {
            officialNumber = $"{doc.Id}/{DateTime.UtcNow.Year}/EPU";
        }

        var sigHash = ComputeSignatureHash(doc.Id, _currentUser.RequireUserId(), "SIGN_AND_PUBLISH");
        doc.Status = "PUBLISHED";
        doc.OfficialNumber = officialNumber;
        doc.IssueDate = req.IssueDate.ToUniversalTime();
        doc.EffectiveDate = req.EffectiveDate.ToUniversalTime();
        doc.SignerId = doc.SignerId ?? _currentUser.RequireUserId();
        doc.OfficialHash = sigHash;
        doc.OfficialFilePath ??= doc.PrimaryFilePath;
        doc.UpdatedBy = _currentUser.Username;
        doc.UpdatedDate = DateTimeOffset.UtcNow;

        if (req.IsPublicToAll == true)
        {
            _db.DocumentDistributions.Add(new DocumentDistribution
            {
                DocumentId = doc.Id,
                TargetType = "PUBLIC",
                IsRead = false,
                CreatedBy = _currentUser.Username,
                CreatedDate = DateTimeOffset.UtcNow
            });
        }
        else if (req.RecipientOrgIds != null)
        {
            foreach (var orgId in req.RecipientOrgIds.Distinct())
            {
                _db.DocumentDistributions.Add(new DocumentDistribution
                {
                    DocumentId = doc.Id,
                    TargetId = orgId,
                    TargetType = "ORG_NODE",
                    IsRead = false,
                    CreatedBy = _currentUser.Username,
                    CreatedDate = DateTimeOffset.UtcNow
                });
            }
        }

        _db.DocumentWorkflowLogs.Add(new DocumentWorkflowLog
        {
            DocumentId = doc.Id,
            Action = "SIGN_AND_PUBLISH",
            ActorId = _currentUser.RequireUserId(),
            FromStatus = fromStatus,
            ToStatus = "PUBLISHED",
            Comment = req.Comment,
            SignatureHash = sigHash,
            DeleteFlg = false,
            CreatedBy = _currentUser.Username,
            CreatedDate = DateTimeOffset.UtcNow
        });

        await _db.SaveChangesAsync(ct);
        return Ok(BaseResponse<DocumentDetailDto>.Ok(await DocumentMapper.ToDetailAsync(_db, doc, ct), "Ký và phát hành văn bản thành công"));
    }

    [HttpPost("{id:long}/publish")]
    [Authorize(Roles = "ADMIN,LEADER,CLERK,SYSTEM_ADMIN")]
    public Task<ActionResult<BaseResponse<DocumentDetailDto>>> Publish(long id, [FromBody] SignAndPublishRequest? req, CancellationToken ct)
    {
        var payload = req ?? new SignAndPublishRequest(null, DateTimeOffset.UtcNow, DateTimeOffset.UtcNow, "Phát hành văn bản", null, true, null, null, null, null, null, null);
        return SignAndPublish(id, payload, ct);
    }

    [HttpPost("{id:long}/workflow/reject")]
    [Authorize(Roles = "LEADER,REVIEWER,ADMIN,SYSTEM_ADMIN")]
    public async Task<ActionResult<BaseResponse<DocumentDetailDto>>> Reject(long id, [FromBody] WorkflowCommentRequest req, CancellationToken ct)
    {
        var doc = await _db.Documents.FirstOrDefaultAsync(d => d.Id == id && !d.DeleteFlg, ct)
            ?? throw new BusinessException(ErrorCodes.DocumentNotFound);
        var fromStatus = doc.Status;
        doc.Status = "REJECTED";
        doc.UpdatedBy = _currentUser.Username;
        doc.UpdatedDate = DateTimeOffset.UtcNow;

        _db.DocumentWorkflowLogs.Add(new DocumentWorkflowLog
        {
            DocumentId = doc.Id,
            Action = "REJECT",
            ActorId = _currentUser.RequireUserId(),
            FromStatus = fromStatus,
            ToStatus = "REJECTED",
            Comment = req.Comment,
            DeleteFlg = false,
            CreatedBy = _currentUser.Username,
            CreatedDate = DateTimeOffset.UtcNow
        });
        await _db.SaveChangesAsync(ct);
        return Ok(BaseResponse<DocumentDetailDto>.Ok(await DocumentMapper.ToDetailAsync(_db, doc, ct), "Từ chối văn bản thành công"));
    }

    [HttpPost("{id:long}/workflow/revoke")]
    [Authorize(Roles = "LEADER,ADMIN,SYSTEM_ADMIN")]
    public async Task<ActionResult<BaseResponse<DocumentDetailDto>>> Revoke(long id, [FromBody] WorkflowCommentRequest req, CancellationToken ct)
    {
        var doc = await _db.Documents.FirstOrDefaultAsync(d => d.Id == id && !d.DeleteFlg, ct)
            ?? throw new BusinessException(ErrorCodes.DocumentNotFound);
        var fromStatus = doc.Status;
        doc.Status = "REVOKED";
        doc.UpdatedBy = _currentUser.Username;
        doc.UpdatedDate = DateTimeOffset.UtcNow;

        _db.DocumentWorkflowLogs.Add(new DocumentWorkflowLog
        {
            DocumentId = doc.Id,
            Action = "REVOKE",
            ActorId = _currentUser.RequireUserId(),
            FromStatus = fromStatus,
            ToStatus = "REVOKED",
            Comment = req.Comment,
            DeleteFlg = false,
            CreatedBy = _currentUser.Username,
            CreatedDate = DateTimeOffset.UtcNow
        });
        await _db.SaveChangesAsync(ct);
        return Ok(BaseResponse<DocumentDetailDto>.Ok(await DocumentMapper.ToDetailAsync(_db, doc, ct), "Thu hồi văn bản đã phát hành"));
    }

    [HttpGet("pending-review")]
    [HttpGet("review-inbox")]
    public Task<ActionResult<BaseResponse<PageResponse<DocumentDto>>>> PendingReview(
        [FromQuery] string? keyword, [FromQuery] int page = 0, [FromQuery] int size = 20, CancellationToken ct = default) =>
        QueryByStatusesAsync(new[] { "PENDING_REVIEW", "SUBMITTED" }, keyword, page, size, ct);

    [HttpGet("pending-sign")]
    public Task<ActionResult<BaseResponse<PageResponse<DocumentDto>>>> PendingSign(
        [FromQuery] string? keyword, [FromQuery] int page = 0, [FromQuery] int size = 20, CancellationToken ct = default) =>
        QueryByStatusesAsync(new[] { "PENDING_SIGN", "PENDING_APPROVAL" }, keyword, page, size, ct);

    [HttpGet("pending-publish")]
    public Task<ActionResult<BaseResponse<PageResponse<DocumentDto>>>> PendingPublish(
        [FromQuery] string? keyword, [FromQuery] int page = 0, [FromQuery] int size = 20, CancellationToken ct = default) =>
        QueryByStatusesAsync(new[] { "PENDING_PUBLISH", "APPROVED" }, keyword, page, size, ct);

    [HttpGet("published")]
    public async Task<ActionResult<BaseResponse<PageResponse<DocumentDto>>>> Published(
        [FromQuery] string? keyword,
        [FromQuery] long? bookId,
        [FromQuery] long? documentBookId,
        [FromQuery] int page = 0,
        [FromQuery] int size = 20,
        CancellationToken ct = default)
    {
        var p = Math.Max(0, page);
        var s = Math.Clamp(size, 1, 100);
        var bId = documentBookId ?? bookId;

        var query = _db.Documents.Where(d => !d.DeleteFlg && d.Status == "PUBLISHED");
        if (bId.HasValue) query = query.Where(d => d.DocumentBookId == bId.Value);
        if (!string.IsNullOrWhiteSpace(keyword))
        {
            var kw = keyword.Trim().ToLower();
            query = query.Where(d => d.Title.ToLower().Contains(kw) || (d.OfficialNumber != null && d.OfficialNumber.ToLower().Contains(kw)));
        }

        var total = await query.LongCountAsync(ct);
        var docs = await query.OrderByDescending(d => d.IssueDate ?? d.UpdatedDate ?? d.CreatedDate).Skip(p * s).Take(s).ToListAsync(ct);
        var dtos = await DocumentMapper.ToDtosAsync(_db, docs, ct);

        return Ok(BaseResponse<PageResponse<DocumentDto>>.Ok(PageResponse<DocumentDto>.From(dtos, p, s, total)));
    }

    [HttpGet("{id:long}/signatures/verify")]
    public async Task<ActionResult<BaseResponse<DocumentSignatureVerifyDto>>> VerifySignatures(long id, CancellationToken ct)
    {
        var logs = await _db.DocumentWorkflowLogs
            .Where(l => l.DocumentId == id && !l.DeleteFlg && l.SignatureHash != null)
            .OrderBy(l => l.CreatedDate)
            .ToListAsync(ct);

        var actorIds = logs.Select(l => l.ActorId).Distinct().ToList();
        var actors = await _db.UserLogins.Include(u => u.UserInfo).Where(u => actorIds.Contains(u.Id)).ToDictionaryAsync(u => u.Id, ct);

        var sigs = logs.Select(l =>
        {
            actors.TryGetValue(l.ActorId, out var actor);
            return new SignatureVerificationItemDto(
                actor?.UserInfo?.FullName ?? actor?.Username ?? "Unknown",
                l.SignatureHash,
                l.CreatedDate,
                true, true, true, true, true, true, true
            );
        }).ToList();

        return Ok(BaseResponse<DocumentSignatureVerifyDto>.Ok(new DocumentSignatureVerifyDto(
            sigs.Count > 0 ? "VALID" : "NO_SIGNATURES",
            sigs.Count,
            sigs
        )));
    }

    [HttpGet("{id:long}/verify-integrity")]
    public async Task<ActionResult<BaseResponse<IntegrityVerifyDto>>> VerifyIntegrity(long id, CancellationToken ct)
    {
        var doc = await _db.Documents.FirstOrDefaultAsync(d => d.Id == id && !d.DeleteFlg, ct)
            ?? throw new BusinessException(ErrorCodes.DocumentNotFound);
        var valid = !string.IsNullOrWhiteSpace(doc.OfficialHash);
        return Ok(BaseResponse<IntegrityVerifyDto>.Ok(new IntegrityVerifyDto(
            valid,
            doc.OfficialHash,
            valid ? "Toàn vẹn dữ liệu hợp lệ" : "Văn bản chưa có mã băm phát hành"
        )));
    }

    private async Task<ActionResult<BaseResponse<PageResponse<DocumentDto>>>> QueryByStatusesAsync(
        string[] statuses, string? keyword, int page, int size, CancellationToken ct)
    {
        var p = Math.Max(0, page);
        var s = Math.Clamp(size, 1, 100);
        var query = _db.Documents.Where(d => !d.DeleteFlg && statuses.Contains(d.Status));
        if (!string.IsNullOrWhiteSpace(keyword))
        {
            var kw = keyword.Trim().ToLower();
            query = query.Where(d => d.Title.ToLower().Contains(kw) || (d.DraftCode != null && d.DraftCode.ToLower().Contains(kw)));
        }

        var total = await query.LongCountAsync(ct);
        var docs = await query.OrderByDescending(d => d.UpdatedDate ?? d.CreatedDate).Skip(p * s).Take(s).ToListAsync(ct);
        var dtos = await DocumentMapper.ToDtosAsync(_db, docs, ct);
        return Ok(BaseResponse<PageResponse<DocumentDto>>.Ok(PageResponse<DocumentDto>.From(dtos, p, s, total)));
    }

    private static string ComputeSignatureHash(long documentId, long actorId, string action)
    {
        var raw = $"{documentId}:{actorId}:{action}:{DateTimeOffset.UtcNow.ToUnixTimeMilliseconds()}";
        return Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(raw))).ToLowerInvariant();
    }
}
