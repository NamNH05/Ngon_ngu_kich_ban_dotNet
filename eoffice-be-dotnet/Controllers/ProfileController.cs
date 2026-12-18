using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using EOffice.Api.Common;
using EOffice.Api.Data;
using EOffice.Api.Services;

namespace EOffice.Api.Controllers;

[ApiController]
[Route("api/v1/profile")]
[Authorize]
public class ProfileController : ControllerBase
{
    private readonly EOfficeDbContext _db;
    private readonly CurrentUserService _currentUser;
    private readonly JwtService _jwtService;
    private readonly PermissionService _permissionService;

    public ProfileController(
        EOfficeDbContext db,
        CurrentUserService currentUser,
        JwtService jwtService,
        PermissionService permissionService)
    {
        _db = db;
        _currentUser = currentUser;
        _jwtService = jwtService;
        _permissionService = permissionService;
    }

    public record CompleteProfileRequest(
        string FullName,
        string? EmployeeCode,
        DateOnly? DateOfBirth,
        string? Gender,
        string? ContactEmail,
        string? ContactPhone,
        string? Address,
        string? AcademicTitle,
        string? AcademicDegree,
        DateOnly? JoinOrgDate,
        string? EmploymentStatusCd,
        string? AvatarUrl,
        string? NationalIdNumber,
        DateOnly? PartyMembershipDate
    );

    public record CompleteProfileResponseDto(
        string AccessToken,
        long ExpiresIn,
        AuthController.MeResponseDto Profile
    );

    [HttpPut("me")]
    public async Task<ActionResult<BaseResponse<CompleteProfileResponseDto>>> UpdateMe(
        [FromBody] CompleteProfileRequest req,
        CancellationToken ct)
    {
        if (string.IsNullOrWhiteSpace(req.FullName))
        {
            throw new BusinessException(ErrorCodes.ValidationError, "Họ tên không được để trống");
        }

        var user = await _currentUser.RequireUserAsync(ct);
        var info = await _db.UserInfos.FirstOrDefaultAsync(i => i.UserLoginId == user.Id && !i.DeleteFlg, ct);

        if (info == null)
        {
            info = new UserInfo
            {
                UserLoginId = user.Id,
                FullName = req.FullName.Trim(),
                EmploymentStatusCd = string.IsNullOrWhiteSpace(req.EmploymentStatusCd) ? "ACTIVE" : req.EmploymentStatusCd,
                DeleteFlg = false,
                CreatedBy = user.Username,
                CreatedDate = DateTimeOffset.UtcNow
            };
            _db.UserInfos.Add(info);
        }
        else
        {
            info.FullName = req.FullName.Trim();
            info.UpdatedBy = user.Username;
            info.UpdatedDate = DateTimeOffset.UtcNow;
        }

        info.EmployeeCode = req.EmployeeCode ?? info.EmployeeCode;
        info.DateOfBirth = req.DateOfBirth ?? info.DateOfBirth;
        info.Gender = req.Gender ?? info.Gender;
        info.ContactEmail = req.ContactEmail ?? info.ContactEmail;
        info.ContactPhone = req.ContactPhone ?? info.ContactPhone;
        info.Address = req.Address ?? info.Address;
        info.AcademicTitle = req.AcademicTitle ?? info.AcademicTitle;
        info.AcademicDegree = req.AcademicDegree ?? info.AcademicDegree;
        info.JoinOrgDate = req.JoinOrgDate ?? info.JoinOrgDate;
        if (!string.IsNullOrWhiteSpace(req.EmploymentStatusCd)) info.EmploymentStatusCd = req.EmploymentStatusCd;
        info.AvatarUrl = req.AvatarUrl ?? info.AvatarUrl;
        info.NationalIdNumber = req.NationalIdNumber ?? info.NationalIdNumber;
        info.PartyMembershipDate = req.PartyMembershipDate ?? info.PartyMembershipDate;

        await _db.SaveChangesAsync(ct);

        var orgId = await _permissionService.GetPrimaryOrgIdAsync(user.Id, ct);
        var accessToken = _jwtService.GenerateAccessToken(user.Id, user.Username, user.Role, true, orgId);

        var me = new AuthController.MeResponseDto(
            user.Id,
            user.Username,
            user.Email,
            user.Role,
            user.UserStatusCd,
            user.MustChangePassword,
            user.PasswordExpiredAt,
            user.LastLoginAt,
            info.FullName,
            info.DateOfBirth,
            info.Gender,
            info.NationalIdNumber,
            info.AvatarUrl,
            info.ContactEmail,
            info.ContactPhone,
            info.Address,
            info.EmployeeCode,
            info.AcademicTitle,
            info.AcademicDegree,
            info.PartyMembershipDate,
            info.EmploymentStatusCd,
            info.JoinOrgDate,
            true,
            info.FullName
        );

        return Ok(BaseResponse<CompleteProfileResponseDto>.Ok(
            new CompleteProfileResponseDto(accessToken, _jwtService.Options.AccessTokenMinutes * 60L, me),
            "Cập nhật hồ sơ thành công"
        ));
    }
}
