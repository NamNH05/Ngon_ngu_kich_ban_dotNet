using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using EOffice.Api.Common;
using EOffice.Api.Data;
using EOffice.Api.Services;

namespace EOffice.Api.Controllers;

[ApiController]
[Route("api/v1/position-permissions")]
[Authorize]
public class PositionPermissionController : ControllerBase
{
    private readonly EOfficeDbContext _db;
    private readonly CurrentUserService _currentUser;

    public PositionPermissionController(EOfficeDbContext db, CurrentUserService currentUser)
    {
        _db = db;
        _currentUser = currentUser;
    }

    public record UpdateDraftSignRequest(bool Allowed);

    [HttpPut("{positionCd}/draft-sign")]
    [Authorize(Roles = "ADMIN,SYSTEM_ADMIN")]
    public async Task<ActionResult<BaseResponse<object>>> UpdateDraftSign(string positionCd, [FromBody] UpdateDraftSignRequest req, CancellationToken ct)
    {
        var pos = positionCd.Trim().ToUpperInvariant();
        var perm = await _db.PositionPermissions
            .FirstOrDefaultAsync(p => p.PositionCd == pos && p.PermissionCd == "DOCUMENT_SIGN_DRAFT", ct);

        if (req.Allowed)
        {
            if (perm == null)
            {
                _db.PositionPermissions.Add(new PositionPermission
                {
                    PositionCd = pos,
                    PermissionCd = "DOCUMENT_SIGN_DRAFT",
                    InheritToChildren = false,
                    DeleteFlg = false,
                    CreatedBy = _currentUser.Username,
                    CreatedDate = DateTimeOffset.UtcNow
                });
            }
            else
            {
                perm.DeleteFlg = false;
                perm.UpdatedBy = _currentUser.Username;
                perm.UpdatedDate = DateTimeOffset.UtcNow;
            }
        }
        else if (perm != null)
        {
            perm.DeleteFlg = true;
            perm.UpdatedBy = _currentUser.Username;
            perm.UpdatedDate = DateTimeOffset.UtcNow;
        }

        await _db.SaveChangesAsync(ct);
        return Ok(BaseResponse<object>.Ok(null, "Cập nhật quyền ký nháy thành công"));
    }
}
