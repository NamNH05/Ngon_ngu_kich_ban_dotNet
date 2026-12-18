using System.Security.Claims;
using Microsoft.EntityFrameworkCore;
using EOffice.Api.Common;
using EOffice.Api.Data;

namespace EOffice.Api.Services;

public class CurrentUserService
{
    private readonly IHttpContextAccessor _httpContextAccessor;
    private readonly EOfficeDbContext _db;

    public CurrentUserService(IHttpContextAccessor httpContextAccessor, EOfficeDbContext db)
    {
        _httpContextAccessor = httpContextAccessor;
        _db = db;
    }

    public long? UserId
    {
        get
        {
            var user = _httpContextAccessor.HttpContext?.User;
            var sub = user?.FindFirst("sub")?.Value ?? user?.FindFirst(ClaimTypes.NameIdentifier)?.Value;
            return long.TryParse(sub, out var id) ? id : null;
        }
    }

    public string Username =>
        _httpContextAccessor.HttpContext?.User?.FindFirst("username")?.Value
        ?? _httpContextAccessor.HttpContext?.User?.Identity?.Name
        ?? "system";

    public string Role =>
        _httpContextAccessor.HttpContext?.User?.FindFirst("role")?.Value
        ?? _httpContextAccessor.HttpContext?.User?.FindFirst(ClaimTypes.Role)?.Value
        ?? "USER";

    public bool IsAdmin => Role is "ADMIN" or "SYSTEM_ADMIN";

    public long RequireUserId()
    {
        return UserId ?? throw new BusinessException(ErrorCodes.Unauthorized);
    }

    public async Task<UserLogin> RequireUserAsync(CancellationToken ct = default)
    {
        var userId = RequireUserId();
        var user = await _db.UserLogins
            .Include(u => u.UserInfo)
            .FirstOrDefaultAsync(u => u.Id == userId && !u.DeleteFlg, ct);
        if (user == null)
        {
            throw new BusinessException(ErrorCodes.Unauthorized);
        }
        return user;
    }
}
