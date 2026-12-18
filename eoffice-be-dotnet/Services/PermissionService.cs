using Microsoft.EntityFrameworkCore;
using EOffice.Api.Data;

namespace EOffice.Api.Services;

public class PermissionService
{
    private readonly EOfficeDbContext _db;

    public PermissionService(EOfficeDbContext db)
    {
        _db = db;
    }

    public async Task<HashSet<string>> GetEffectivePermissionsAsync(long userId, string role, CancellationToken ct = default)
    {
        var perms = new HashSet<string>(StringComparer.OrdinalIgnoreCase);

        var rolePerms = await _db.RolePermissions
            .Where(rp => !rp.DeleteFlg && rp.Role == role)
            .Select(rp => rp.PermissionCd)
            .ToListAsync(ct);
        foreach (var p in rolePerms) perms.Add(p);

        var now = DateTimeOffset.UtcNow;
        var activePositions = await _db.PositionAssignments
            .Where(pa => !pa.DeleteFlg
                && pa.UserLoginId == userId
                && pa.ActualDismissalDate == null
                && pa.EffectiveFrom <= now
                && (pa.EffectiveTo == null || pa.EffectiveTo >= now))
            .Select(pa => pa.PositionCd)
            .Distinct()
            .ToListAsync(ct);

        if (activePositions.Count > 0)
        {
            var posPerms = await _db.PositionPermissions
                .Where(pp => !pp.DeleteFlg && activePositions.Contains(pp.PositionCd))
                .Select(pp => pp.PermissionCd)
                .ToListAsync(ct);
            foreach (var p in posPerms) perms.Add(p);
        }

        return perms;
    }

    public async Task<List<PositionAssignment>> GetActivePositionsAsync(long userId, CancellationToken ct = default)
    {
        var now = DateTimeOffset.UtcNow;
        return await _db.PositionAssignments
            .Where(pa => !pa.DeleteFlg
                && pa.UserLoginId == userId
                && pa.ActualDismissalDate == null
                && pa.EffectiveFrom <= now
                && (pa.EffectiveTo == null || pa.EffectiveTo >= now))
            .OrderByDescending(pa => pa.EffectiveFrom)
            .ToListAsync(ct);
    }

    public async Task<long?> GetPrimaryOrgIdAsync(long userId, CancellationToken ct = default)
    {
        var active = await GetActivePositionsAsync(userId, ct);
        return active.FirstOrDefault()?.OrgNodeId;
    }

    public async Task<bool> HasAuthorityAsync(long userId, string role, string permissionCd, CancellationToken ct = default)
    {
        if (role is "ADMIN" or "SYSTEM_ADMIN") return true;
        var perms = await GetEffectivePermissionsAsync(userId, role, ct);
        return perms.Contains(permissionCd);
    }
}
