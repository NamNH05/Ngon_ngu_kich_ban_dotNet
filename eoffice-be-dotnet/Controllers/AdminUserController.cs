using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using EOffice.Api.Common;
using EOffice.Api.Data;
using EOffice.Api.Services;

namespace EOffice.Api.Controllers;

[ApiController]
[Route("api/v1/admin/users")]
[Authorize(Roles = "ADMIN,SYSTEM_ADMIN")]
public class AdminUserController : ControllerBase
{
    private readonly EOfficeDbContext _db;
    private readonly CurrentUserService _currentUser;

    public AdminUserController(EOfficeDbContext db, CurrentUserService currentUser)
    {
        _db = db;
        _currentUser = currentUser;
    }

    public record AdminUserDto(
        long Id,
        string Username,
        string? Email,
        string Role,
        string UserStatusCd,
        bool MustChangePassword,
        bool DeleteFlg,
        DateTimeOffset? LastLoginAt,
        DateTimeOffset CreatedDate,
        string? FullName,
        string? DisplayName,
        string? EmployeeCode,
        string? ContactPhone,
        string? ContactEmail,
        bool ProfileCompleted
    );

    public record CreateAdminUserRequest(string Username, string Email, string? Password, string Role, bool? MustChangePassword, string? FullName);
    public record UpdateAdminUserRequest(string? Username, string? Email, string? Password, string? Role, bool? MustChangePassword);
    public record UpdateRoleRequest(string Role);

    [HttpGet]
    public async Task<ActionResult<BaseResponse<PageResponse<AdminUserDto>>>> List(
        [FromQuery] string? keyword,
        [FromQuery] string? role,
        [FromQuery] string? userStatusCd,
        [FromQuery] bool? deleted,
        [FromQuery] int page = 1,
        [FromQuery] int size = 10,
        [FromQuery] string? sortBy = null,
        [FromQuery] string? sortDirection = "DESC",
        CancellationToken ct = default)
    {
        var p = Math.Max(1, page);
        var s = Math.Clamp(size, 1, 100);

        var query = _db.UserLogins.Include(u => u.UserInfo).AsQueryable();

        if (deleted.HasValue)
        {
            query = query.Where(u => u.DeleteFlg == deleted.Value);
        }
        else
        {
            query = query.Where(u => !u.DeleteFlg);
        }

        if (!string.IsNullOrWhiteSpace(keyword))
        {
            var kw = keyword.Trim().ToLower();
            query = query.Where(u =>
                u.Username.ToLower().Contains(kw) ||
                (u.Email != null && u.Email.ToLower().Contains(kw)) ||
                (u.UserInfo != null && u.UserInfo.FullName.ToLower().Contains(kw)));
        }

        if (!string.IsNullOrWhiteSpace(role))
        {
            query = query.Where(u => u.Role == role.Trim());
        }

        if (!string.IsNullOrWhiteSpace(userStatusCd))
        {
            query = query.Where(u => u.UserStatusCd == userStatusCd.Trim());
        }

        var total = await query.LongCountAsync(ct);
        var asc = string.Equals(sortDirection, "ASC", StringComparison.OrdinalIgnoreCase);

        query = sortBy?.ToLowerInvariant() switch
        {
            "username" => asc ? query.OrderBy(u => u.Username) : query.OrderByDescending(u => u.Username),
            "role" => asc ? query.OrderBy(u => u.Role) : query.OrderByDescending(u => u.Role),
            _ => asc ? query.OrderBy(u => u.Id) : query.OrderByDescending(u => u.Id)
        };

        var items = await query.Skip((p - 1) * s).Take(s).ToListAsync(ct);
        var dtos = items.Select(ToDto).ToList();

        return Ok(BaseResponse<PageResponse<AdminUserDto>>.Ok(PageResponse<AdminUserDto>.From(dtos, p - 1, s, total)));
    }

    [HttpGet("{id:long}")]
    public async Task<ActionResult<BaseResponse<AdminUserDto>>> GetById(long id, CancellationToken ct)
    {
        var user = await _db.UserLogins.Include(u => u.UserInfo).FirstOrDefaultAsync(u => u.Id == id, ct)
            ?? throw new BusinessException(ErrorCodes.NotFound, "Không tìm thấy người dùng");
        return Ok(BaseResponse<AdminUserDto>.Ok(ToDto(user)));
    }

    [HttpPost]
    public async Task<ActionResult<BaseResponse<AdminUserDto>>> Create([FromBody] CreateAdminUserRequest req, CancellationToken ct)
    {
        if (string.IsNullOrWhiteSpace(req.Username) || string.IsNullOrWhiteSpace(req.Email))
        {
            throw new BusinessException(ErrorCodes.ValidationError, "Username và Email là bắt buộc");
        }

        var username = req.Username.Trim();
        var email = req.Email.Trim();
        if (await _db.UserLogins.AnyAsync(u => u.Username == username, ct))
        {
            throw new BusinessException(ErrorCodes.UsernameAlreadyExists);
        }
        if (await _db.UserLogins.AnyAsync(u => u.Email == email, ct))
        {
            throw new BusinessException(ErrorCodes.EmailAlreadyExists);
        }

        var rawPass = string.IsNullOrWhiteSpace(req.Password) ? "ChangeMe@123" : req.Password;
        var user = new UserLogin
        {
            Username = username,
            Email = email,
            PasswordHash = BCrypt.Net.BCrypt.HashPassword(rawPass, 12),
            Role = string.IsNullOrWhiteSpace(req.Role) ? "USER" : req.Role.Trim().ToUpperInvariant(),
            UserStatusCd = "ACTIVE",
            MustChangePassword = req.MustChangePassword ?? false,
            FailedLoginAttempts = 0,
            DeleteFlg = false,
            CreatedBy = _currentUser.Username,
            CreatedDate = DateTimeOffset.UtcNow
        };
        _db.UserLogins.Add(user);
        await _db.SaveChangesAsync(ct);

        if (!string.IsNullOrWhiteSpace(req.FullName))
        {
            var info = new UserInfo
            {
                UserLoginId = user.Id,
                FullName = req.FullName.Trim(),
                EmploymentStatusCd = "ACTIVE",
                DeleteFlg = false,
                CreatedBy = _currentUser.Username,
                CreatedDate = DateTimeOffset.UtcNow
            };
            _db.UserInfos.Add(info);
            await _db.SaveChangesAsync(ct);
            user.UserInfo = info;
        }

        return Ok(BaseResponse<AdminUserDto>.Ok(ToDto(user), "Tạo người dùng thành công"));
    }

    [HttpPut("{id:long}")]
    public async Task<ActionResult<BaseResponse<AdminUserDto>>> Update(long id, [FromBody] UpdateAdminUserRequest req, CancellationToken ct)
    {
        var user = await _db.UserLogins.Include(u => u.UserInfo).FirstOrDefaultAsync(u => u.Id == id && !u.DeleteFlg, ct)
            ?? throw new BusinessException(ErrorCodes.NotFound);

        if (!string.IsNullOrWhiteSpace(req.Username)) user.Username = req.Username.Trim();
        if (!string.IsNullOrWhiteSpace(req.Email)) user.Email = req.Email.Trim();
        if (!string.IsNullOrWhiteSpace(req.Password)) user.PasswordHash = BCrypt.Net.BCrypt.HashPassword(req.Password, 12);
        if (!string.IsNullOrWhiteSpace(req.Role)) user.Role = req.Role.Trim().ToUpperInvariant();
        if (req.MustChangePassword.HasValue) user.MustChangePassword = req.MustChangePassword.Value;

        user.UpdatedBy = _currentUser.Username;
        user.UpdatedDate = DateTimeOffset.UtcNow;
        await _db.SaveChangesAsync(ct);

        return Ok(BaseResponse<AdminUserDto>.Ok(ToDto(user), "Cập nhật người dùng thành công"));
    }

    [HttpPost("{id:long}/role")]
    public async Task<ActionResult<BaseResponse<AdminUserDto>>> UpdateRole(long id, [FromBody] UpdateRoleRequest req, CancellationToken ct)
    {
        var user = await _db.UserLogins.Include(u => u.UserInfo).FirstOrDefaultAsync(u => u.Id == id && !u.DeleteFlg, ct)
            ?? throw new BusinessException(ErrorCodes.NotFound);

        user.Role = req.Role.Trim().ToUpperInvariant();
        user.UpdatedBy = _currentUser.Username;
        user.UpdatedDate = DateTimeOffset.UtcNow;
        await _db.SaveChangesAsync(ct);

        return Ok(BaseResponse<AdminUserDto>.Ok(ToDto(user), "Cập nhật vai trò thành công"));
    }

    [HttpPost("{id:long}/lock")]
    public Task<ActionResult<BaseResponse<string>>> Lock(long id, CancellationToken ct) =>
        ChangeStatusAsync(id, "LOCKED", false, "Khóa tài khoản thành công", ct);

    [HttpPost("{id:long}/unlock")]
    public Task<ActionResult<BaseResponse<string>>> Unlock(long id, CancellationToken ct) =>
        ChangeStatusAsync(id, "ACTIVE", false, "Mở khóa tài khoản thành công", ct);

    [HttpPost("{id:long}/ban")]
    public Task<ActionResult<BaseResponse<string>>> Ban(long id, CancellationToken ct) =>
        ChangeStatusAsync(id, "BANNED", false, "Vô hiệu hóa tài khoản thành công", ct);

    [HttpPost("{id:long}/activate")]
    public Task<ActionResult<BaseResponse<string>>> Activate(long id, CancellationToken ct) =>
        ChangeStatusAsync(id, "ACTIVE", false, "Kích hoạt tài khoản thành công", ct);

    [HttpDelete("{id:long}")]
    public Task<ActionResult<BaseResponse<string>>> SoftDelete(long id, CancellationToken ct) =>
        ChangeStatusAsync(id, null, true, "Xóa người dùng thành công", ct);

    [HttpPost("{id:long}/restore")]
    public Task<ActionResult<BaseResponse<string>>> Restore(long id, CancellationToken ct) =>
        ChangeStatusAsync(id, "ACTIVE", false, "Khôi phục người dùng thành công", ct);

    private async Task<ActionResult<BaseResponse<string>>> ChangeStatusAsync(long id, string? status, bool deleteFlg, string msg, CancellationToken ct)
    {
        var user = await _db.UserLogins.FirstOrDefaultAsync(u => u.Id == id, ct)
            ?? throw new BusinessException(ErrorCodes.NotFound);

        if (status != null)
        {
            user.UserStatusCd = status;
            user.FailedLoginAttempts = 0;
            user.LockoutUntil = null;
        }
        user.DeleteFlg = deleteFlg;
        user.UpdatedBy = _currentUser.Username;
        user.UpdatedDate = DateTimeOffset.UtcNow;
        await _db.SaveChangesAsync(ct);

        return Ok(BaseResponse<string>.Ok(msg, msg));
    }

    private static AdminUserDto ToDto(UserLogin u) => new(
        u.Id,
        u.Username,
        u.Email,
        u.Role,
        u.UserStatusCd,
        u.MustChangePassword,
        u.DeleteFlg,
        u.LastLoginAt,
        u.CreatedDate,
        u.UserInfo?.FullName,
        u.UserInfo?.FullName ?? u.Username,
        u.UserInfo?.EmployeeCode,
        u.UserInfo?.ContactPhone,
        u.UserInfo?.ContactEmail,
        u.UserInfo != null
    );
}
