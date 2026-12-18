using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using EOffice.Api.Common;
using EOffice.Api.Data;
using EOffice.Api.Services;

namespace EOffice.Api.Controllers;

[ApiController]
[Route("api/v1/position-assignments")]
[Authorize(Roles = "ADMIN,SYSTEM_ADMIN")]
public class PositionAssignmentController : ControllerBase
{
    private readonly EOfficeDbContext _db;
    private readonly CurrentUserService _currentUser;

    public PositionAssignmentController(EOfficeDbContext db, CurrentUserService currentUser)
    {
        _db = db;
        _currentUser = currentUser;
    }

    public record PositionAssignmentDto(
        long Id,
        long UserLoginId,
        string? Username,
        string? FullName,
        long OrgNodeId,
        string? OrgNodeName,
        string PositionCd,
        string? PositionName,
        DateTimeOffset EffectiveFrom,
        DateTimeOffset? EffectiveTo,
        DateTimeOffset? ActualDismissalDate,
        string? DismissalReasonCd,
        string? DismissalNote,
        bool Active
    );

    public record CreatePositionAssignmentRequest(
        long UserLoginId,
        long OrgNodeId,
        string PositionCd,
        DateTimeOffset EffectiveFrom,
        DateTimeOffset? EffectiveTo
    );

    public record UpdatePositionAssignmentRequest(
        DateTimeOffset? EffectiveTo,
        DateTimeOffset? ActualDismissalDate,
        string? DismissalReasonCd,
        string? DismissalNote
    );

    public record DismissRequest(
        DateTimeOffset? ActualDismissalDate,
        string? DismissalReasonCd,
        string? DismissalNote
    );

    [HttpGet("user/{userLoginId:long}")]
    public Task<ActionResult<BaseResponse<PageResponse<PositionAssignmentDto>>>> ByUser(
        long userLoginId, [FromQuery] DateTimeOffset? atTime, [FromQuery] int page = 0, [FromQuery] int size = 50, CancellationToken ct = default) =>
        QueryAssignmentsAsync(userLoginId, null, false, atTime, page, size, ct);

    [HttpGet("org-node/{orgNodeId:long}")]
    public Task<ActionResult<BaseResponse<PageResponse<PositionAssignmentDto>>>> ByOrgNode(
        long orgNodeId, [FromQuery] DateTimeOffset? atTime, [FromQuery] int page = 0, [FromQuery] int size = 50, CancellationToken ct = default) =>
        QueryAssignmentsAsync(null, orgNodeId, false, atTime, page, size, ct);

    [HttpGet("user/{userLoginId:long}/active")]
    public Task<ActionResult<BaseResponse<PageResponse<PositionAssignmentDto>>>> ActiveByUser(
        long userLoginId, [FromQuery] DateTimeOffset? atTime, [FromQuery] int page = 0, [FromQuery] int size = 50, CancellationToken ct = default) =>
        QueryAssignmentsAsync(userLoginId, null, true, atTime, page, size, ct);

    [HttpGet("{id:long}")]
    public async Task<ActionResult<BaseResponse<PositionAssignmentDto>>> GetById(long id, CancellationToken ct)
    {
        var pa = await _db.PositionAssignments.FirstOrDefaultAsync(p => p.Id == id && !p.DeleteFlg, ct)
            ?? throw new BusinessException(ErrorCodes.PositionAssignmentNotFound);
        var dtos = await HydrateAsync(new List<PositionAssignment> { pa }, ct);
        return Ok(BaseResponse<PositionAssignmentDto>.Ok(dtos[0]));
    }

    [HttpPost]
    public async Task<ActionResult<BaseResponse<PositionAssignmentDto>>> Create([FromBody] CreatePositionAssignmentRequest req, CancellationToken ct)
    {
        var posCd = req.PositionCd.Trim().ToUpperInvariant();
        var effectiveTo = req.EffectiveTo ?? req.EffectiveFrom.AddYears(5);

        var pa = new PositionAssignment
        {
            UserLoginId = req.UserLoginId,
            OrgNodeId = req.OrgNodeId,
            PositionCd = posCd,
            EffectiveFrom = req.EffectiveFrom.ToUniversalTime(),
            EffectiveTo = effectiveTo.ToUniversalTime(),
            DeleteFlg = false,
            CreatedBy = _currentUser.Username,
            CreatedDate = DateTimeOffset.UtcNow
        };
        _db.PositionAssignments.Add(pa);
        await _db.SaveChangesAsync(ct);

        var dtos = await HydrateAsync(new List<PositionAssignment> { pa }, ct);
        return Ok(BaseResponse<PositionAssignmentDto>.Ok(dtos[0], "Bổ nhiệm chức vụ thành công"));
    }

    [HttpPut("{id:long}")]
    public async Task<ActionResult<BaseResponse<PositionAssignmentDto>>> Update(long id, [FromBody] UpdatePositionAssignmentRequest req, CancellationToken ct)
    {
        var pa = await _db.PositionAssignments.FirstOrDefaultAsync(p => p.Id == id && !p.DeleteFlg, ct)
            ?? throw new BusinessException(ErrorCodes.PositionAssignmentNotFound);

        if (req.EffectiveTo.HasValue) pa.EffectiveTo = req.EffectiveTo.Value.ToUniversalTime();
        if (req.ActualDismissalDate.HasValue) pa.ActualDismissalDate = req.ActualDismissalDate.Value.ToUniversalTime();
        if (req.DismissalReasonCd != null) pa.DismissalReasonCd = req.DismissalReasonCd;
        if (req.DismissalNote != null) pa.DismissalNote = req.DismissalNote;
        pa.UpdatedBy = _currentUser.Username;
        pa.UpdatedDate = DateTimeOffset.UtcNow;

        await _db.SaveChangesAsync(ct);
        var dtos = await HydrateAsync(new List<PositionAssignment> { pa }, ct);
        return Ok(BaseResponse<PositionAssignmentDto>.Ok(dtos[0], "Cập nhật bổ nhiệm thành công"));
    }

    [HttpPost("{id:long}/dismiss")]
    public async Task<ActionResult<BaseResponse<object>>> Dismiss(long id, [FromBody] DismissRequest? req, CancellationToken ct)
    {
        var pa = await _db.PositionAssignments.FirstOrDefaultAsync(p => p.Id == id && !p.DeleteFlg, ct)
            ?? throw new BusinessException(ErrorCodes.PositionAssignmentNotFound);
        if (pa.ActualDismissalDate != null)
            throw new BusinessException(ErrorCodes.PositionAssignmentAlreadyDismissed);

        pa.ActualDismissalDate = (req?.ActualDismissalDate ?? DateTimeOffset.UtcNow).ToUniversalTime();
        pa.DismissalReasonCd = string.IsNullOrWhiteSpace(req?.DismissalReasonCd) ? "DISMISSED_EARLY" : req!.DismissalReasonCd;
        pa.DismissalNote = req?.DismissalNote;
        pa.UpdatedBy = _currentUser.Username;
        pa.UpdatedDate = DateTimeOffset.UtcNow;

        await _db.SaveChangesAsync(ct);
        return Ok(BaseResponse<object>.Ok(null, "Miễn nhiệm thành công"));
    }

    [HttpDelete("{id:long}")]
    public async Task<ActionResult<BaseResponse<object>>> Delete(long id, CancellationToken ct)
    {
        var pa = await _db.PositionAssignments.FirstOrDefaultAsync(p => p.Id == id && !p.DeleteFlg, ct)
            ?? throw new BusinessException(ErrorCodes.PositionAssignmentNotFound);
        pa.DeleteFlg = true;
        pa.UpdatedBy = _currentUser.Username;
        pa.UpdatedDate = DateTimeOffset.UtcNow;
        await _db.SaveChangesAsync(ct);
        return Ok(BaseResponse<object>.Ok(null, "Xóa bổ nhiệm thành công"));
    }

    private async Task<ActionResult<BaseResponse<PageResponse<PositionAssignmentDto>>>> QueryAssignmentsAsync(
        long? userLoginId, long? orgNodeId, bool activeOnly, DateTimeOffset? atTime, int page, int size, CancellationToken ct)
    {
        var p = Math.Max(0, page);
        var s = Math.Clamp(size, 1, 100);
        var refTime = (atTime ?? DateTimeOffset.UtcNow).ToUniversalTime();

        var query = _db.PositionAssignments.Where(pa => !pa.DeleteFlg);
        if (userLoginId.HasValue) query = query.Where(pa => pa.UserLoginId == userLoginId.Value);
        if (orgNodeId.HasValue) query = query.Where(pa => pa.OrgNodeId == orgNodeId.Value);
        if (activeOnly || atTime.HasValue)
        {
            query = query.Where(pa =>
                pa.ActualDismissalDate == null &&
                pa.EffectiveFrom <= refTime &&
                (pa.EffectiveTo == null || pa.EffectiveTo >= refTime));
        }

        var total = await query.LongCountAsync(ct);
        var items = await query.OrderByDescending(pa => pa.EffectiveFrom).Skip(p * s).Take(s).ToListAsync(ct);
        var dtos = await HydrateAsync(items, ct);

        return Ok(BaseResponse<PageResponse<PositionAssignmentDto>>.Ok(PageResponse<PositionAssignmentDto>.From(dtos, p, s, total)));
    }

    private async Task<List<PositionAssignmentDto>> HydrateAsync(List<PositionAssignment> list, CancellationToken ct)
    {
        if (list.Count == 0) return new List<PositionAssignmentDto>();

        var userIds = list.Select(x => x.UserLoginId).Distinct().ToList();
        var orgIds = list.Select(x => x.OrgNodeId).Distinct().ToList();
        var users = await _db.UserLogins.Include(u => u.UserInfo).Where(u => userIds.Contains(u.Id)).ToDictionaryAsync(u => u.Id, ct);
        var orgs = await _db.OrgNodes.Where(o => orgIds.Contains(o.Id)).ToDictionaryAsync(o => o.Id, ct);
        var posDict = await _db.DictionaryItems.Where(d => !d.DeleteFlg && d.GroupCd == "POSITION").ToDictionaryAsync(d => d.ItemCd, d => d.NameVn, ct);
        var now = DateTimeOffset.UtcNow;

        return list.Select(pa =>
        {
            users.TryGetValue(pa.UserLoginId, out var u);
            orgs.TryGetValue(pa.OrgNodeId, out var o);
            posDict.TryGetValue(pa.PositionCd, out var posName);
            var active = pa.ActualDismissalDate == null && pa.EffectiveFrom <= now && (pa.EffectiveTo == null || pa.EffectiveTo >= now);

            return new PositionAssignmentDto(
                pa.Id,
                pa.UserLoginId,
                u?.Username,
                u?.UserInfo?.FullName ?? u?.Username,
                pa.OrgNodeId,
                o?.NameVn,
                pa.PositionCd,
                posName ?? pa.PositionCd,
                pa.EffectiveFrom,
                pa.EffectiveTo,
                pa.ActualDismissalDate,
                pa.DismissalReasonCd,
                pa.DismissalNote,
                active
            );
        }).ToList();
    }
}
