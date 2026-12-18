using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using EOffice.Api.Common;
using EOffice.Api.Data;

namespace EOffice.Api.Controllers;

[ApiController]
[Route("api/v1/audit-logs")]
[Authorize(Roles = "ADMIN,SYSTEM_ADMIN")]
public class UserAuditLogController : ControllerBase
{
    private readonly EOfficeDbContext _db;

    public UserAuditLogController(EOfficeDbContext db)
    {
        _db = db;
    }

    [HttpGet]
    public async Task<ActionResult<BaseResponse<PageResponse<UserAuditLog>>>> List(
        [FromQuery] string? username,
        [FromQuery] string? requestUri,
        [FromQuery] string? methodName,
        [FromQuery] string? httpMethod,
        [FromQuery] string? clientIp,
        [FromQuery] DateTimeOffset? createdFrom,
        [FromQuery] DateTimeOffset? createdTo,
        [FromQuery] int page = 1,
        [FromQuery] int size = 20,
        [FromQuery] string? sortDirection = "DESC",
        CancellationToken ct = default)
    {
        var p = Math.Max(1, page);
        var s = Math.Clamp(size, 1, 100);

        var query = _db.UserAuditLogs.AsQueryable();
        if (!string.IsNullOrWhiteSpace(username)) query = query.Where(x => x.Username.ToLower().Contains(username.Trim().ToLower()));
        if (!string.IsNullOrWhiteSpace(requestUri)) query = query.Where(x => x.RequestUri != null && x.RequestUri.ToLower().Contains(requestUri.Trim().ToLower()));
        if (!string.IsNullOrWhiteSpace(methodName)) query = query.Where(x => x.MethodName != null && x.MethodName.ToLower().Contains(methodName.Trim().ToLower()));
        if (!string.IsNullOrWhiteSpace(clientIp)) query = query.Where(x => x.ClientIp != null && x.ClientIp.Contains(clientIp.Trim()));
        if (createdFrom.HasValue) query = query.Where(x => x.CreatedDate >= createdFrom.Value.ToUniversalTime());
        if (createdTo.HasValue) query = query.Where(x => x.CreatedDate <= createdTo.Value.ToUniversalTime());

        var total = await query.LongCountAsync(ct);
        var asc = string.Equals(sortDirection, "ASC", StringComparison.OrdinalIgnoreCase);
        query = asc ? query.OrderBy(x => x.CreatedDate) : query.OrderByDescending(x => x.CreatedDate);

        var items = await query.Skip((p - 1) * s).Take(s).ToListAsync(ct);
        return Ok(BaseResponse<PageResponse<UserAuditLog>>.Ok(PageResponse<UserAuditLog>.From(items, p - 1, s, total)));
    }
}

[ApiController]
[Route("api/v1/change-history-logs")]
[Authorize(Roles = "ADMIN,SYSTEM_ADMIN")]
public class ChangeHistoryLogController : ControllerBase
{
    private readonly EOfficeDbContext _db;

    public ChangeHistoryLogController(EOfficeDbContext db)
    {
        _db = db;
    }

    [HttpGet]
    public async Task<ActionResult<BaseResponse<PageResponse<ChangeHistoryLog>>>> List(
        [FromQuery] string? tableName,
        [FromQuery] string? objectId,
        [FromQuery] string? changedBy,
        [FromQuery] string? action,
        [FromQuery] DateTimeOffset? changedFrom,
        [FromQuery] DateTimeOffset? createdFrom,
        [FromQuery] DateTimeOffset? changedTo,
        [FromQuery] DateTimeOffset? createdTo,
        [FromQuery] int page = 1,
        [FromQuery] int size = 20,
        [FromQuery] string? sortDirection = "DESC",
        CancellationToken ct = default)
    {
        var p = Math.Max(1, page);
        var s = Math.Clamp(size, 1, 100);
        var from = changedFrom ?? createdFrom;
        var to = changedTo ?? createdTo;

        var query = _db.ChangeHistoryLogs.AsQueryable();
        if (!string.IsNullOrWhiteSpace(tableName)) query = query.Where(x => x.TableName.ToLower().Contains(tableName.Trim().ToLower()));
        if (!string.IsNullOrWhiteSpace(objectId)) query = query.Where(x => x.ObjectId.Contains(objectId.Trim()));
        if (!string.IsNullOrWhiteSpace(changedBy)) query = query.Where(x => x.ChangedBy.ToLower().Contains(changedBy.Trim().ToLower()));
        if (!string.IsNullOrWhiteSpace(action)) query = query.Where(x => x.Action == action.Trim().ToUpperInvariant());
        if (from.HasValue) query = query.Where(x => x.ChangedAt >= from.Value.ToUniversalTime());
        if (to.HasValue) query = query.Where(x => x.ChangedAt <= to.Value.ToUniversalTime());

        var total = await query.LongCountAsync(ct);
        var asc = string.Equals(sortDirection, "ASC", StringComparison.OrdinalIgnoreCase);
        query = asc ? query.OrderBy(x => x.ChangedAt) : query.OrderByDescending(x => x.ChangedAt);

        var items = await query.Skip((p - 1) * s).Take(s).ToListAsync(ct);
        return Ok(BaseResponse<PageResponse<ChangeHistoryLog>>.Ok(PageResponse<ChangeHistoryLog>.From(items, p - 1, s, total)));
    }
}
