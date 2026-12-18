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
[Route("api/v1/auth")]
public class AuthController : ControllerBase
{
    private readonly EOfficeDbContext _db;
    private readonly JwtService _jwtService;
    private readonly PermissionService _permissionService;
    private readonly CurrentUserService _currentUser;

    public AuthController(
        EOfficeDbContext db,
        JwtService jwtService,
        PermissionService permissionService,
        CurrentUserService currentUser)
    {
        _db = db;
        _jwtService = jwtService;
        _permissionService = permissionService;
        _currentUser = currentUser;
    }

    public record LoginRequest(string Username, string? Password);
    public record RegisterRequest(string Username, string Email, string? Password, string? Role);
    public record ForgotPasswordRequest(string Email);
    public record ResetPasswordRequest(string Token, string? NewPassword);

    public record TokenUserDto(
        long Id,
        string Username,
        string? Email,
        string Role,
        bool ProfileCompleted,
        string? FullName,
        string? DisplayName,
        string? AvatarUrl
    );

    public record LoginResponseDto(string AccessToken, long ExpiresIn, TokenUserDto User);

    public record MeResponseDto(
        long Id,
        string Username,
        string? Email,
        string Role,
        string UserStatusCd,
        bool MustChangePassword,
        DateTimeOffset? PasswordExpiredAt,
        DateTimeOffset? LastLoginAt,
        string? FullName,
        DateOnly? DateOfBirth,
        string? Gender,
        string? NationalIdNumber,
        string? AvatarUrl,
        string? ContactEmail,
        string? ContactPhone,
        string? Address,
        string? EmployeeCode,
        string? AcademicTitle,
        string? AcademicDegree,
        DateOnly? PartyMembershipDate,
        string? EmploymentStatusCd,
        DateOnly? JoinOrgDate,
        bool ProfileCompleted,
        string? DisplayName
    );

    [HttpPost("login")]
    [AllowAnonymous]
    public async Task<ActionResult<BaseResponse<LoginResponseDto>>> Login([FromBody] LoginRequest req, CancellationToken ct)
    {
        if (string.IsNullOrWhiteSpace(req.Username) || string.IsNullOrWhiteSpace(req.Password))
        {
            throw new BusinessException(ErrorCodes.InvalidCredentials);
        }

        var user = await _db.UserLogins
            .Include(u => u.UserInfo)
            .FirstOrDefaultAsync(u => u.Username == req.Username.Trim() && !u.DeleteFlg, ct);

        if (user == null)
        {
            throw new BusinessException(ErrorCodes.InvalidCredentials);
        }

        if (user.UserStatusCd == "LOCKED")
        {
            throw new BusinessException(ErrorCodes.AccountLocked);
        }

        if (user.UserStatusCd is "DISABLED" or "BANNED" or "INACTIVE")
        {
            throw new BusinessException(ErrorCodes.AccountDisabled);
        }

        if (user.LockoutUntil.HasValue && user.LockoutUntil.Value > DateTimeOffset.UtcNow)
        {
            throw new BusinessException(ErrorCodes.AccountLocked, "Tài khoản đang bị tạm khóa do đăng nhập sai nhiều lần");
        }

        if (!BCrypt.Net.BCrypt.Verify(req.Password, user.PasswordHash))
        {
            user.FailedLoginAttempts += 1;
            if (user.FailedLoginAttempts >= 5)
            {
                user.LockoutUntil = DateTimeOffset.UtcNow.AddMinutes(30);
            }
            user.UpdatedDate = DateTimeOffset.UtcNow;
            await _db.SaveChangesAsync(ct);
            throw new BusinessException(ErrorCodes.InvalidCredentials);
        }

        user.FailedLoginAttempts = 0;
        user.LockoutUntil = null;
        user.LastLoginAt = DateTimeOffset.UtcNow;
        user.UpdatedDate = DateTimeOffset.UtcNow;

        var response = await IssueSessionAsync(user, ct);
        return Ok(BaseResponse<LoginResponseDto>.Ok(response, "Đăng nhập thành công"));
    }

    [HttpPost("register")]
    [AllowAnonymous]
    public async Task<ActionResult<BaseResponse<LoginResponseDto>>> Register([FromBody] RegisterRequest req, CancellationToken ct)
    {
        if (string.IsNullOrWhiteSpace(req.Username) || string.IsNullOrWhiteSpace(req.Email) || string.IsNullOrWhiteSpace(req.Password))
        {
            throw new BusinessException(ErrorCodes.ValidationError, "Vui lòng nhập đầy đủ username, email và password");
        }

        var username = req.Username.Trim();
        var email = req.Email.Trim();

        if (await _db.UserLogins.AnyAsync(u => u.Username == username && !u.DeleteFlg, ct))
        {
            throw new BusinessException(ErrorCodes.UsernameAlreadyExists);
        }
        if (await _db.UserLogins.AnyAsync(u => u.Email == email && !u.DeleteFlg, ct))
        {
            throw new BusinessException(ErrorCodes.EmailAlreadyExists);
        }

        var user = new UserLogin
        {
            Username = username,
            Email = email,
            PasswordHash = BCrypt.Net.BCrypt.HashPassword(req.Password, 12),
            Role = "USER",
            UserStatusCd = "ACTIVE",
            MustChangePassword = false,
            FailedLoginAttempts = 0,
            DeleteFlg = false,
            CreatedBy = username,
            CreatedDate = DateTimeOffset.UtcNow
        };

        _db.UserLogins.Add(user);
        await _db.SaveChangesAsync(ct);

        var response = await IssueSessionAsync(user, ct);
        return Ok(BaseResponse<LoginResponseDto>.Ok(response, "Đăng ký thành công"));
    }

    [HttpGet("me")]
    [Authorize]
    public async Task<ActionResult<BaseResponse<MeResponseDto>>> Me(CancellationToken ct)
    {
        var user = await _currentUser.RequireUserAsync(ct);
        var info = user.UserInfo;
        var profileCompleted = info != null && !string.IsNullOrWhiteSpace(info.FullName);

        var dto = new MeResponseDto(
            user.Id,
            user.Username,
            user.Email,
            user.Role,
            user.UserStatusCd,
            user.MustChangePassword,
            user.PasswordExpiredAt,
            user.LastLoginAt,
            info?.FullName,
            info?.DateOfBirth,
            info?.Gender,
            info?.NationalIdNumber,
            info?.AvatarUrl,
            info?.ContactEmail,
            info?.ContactPhone,
            info?.Address,
            info?.EmployeeCode,
            info?.AcademicTitle,
            info?.AcademicDegree,
            info?.PartyMembershipDate,
            info?.EmploymentStatusCd,
            info?.JoinOrgDate,
            profileCompleted,
            info?.FullName ?? user.Username
        );

        return Ok(BaseResponse<MeResponseDto>.Ok(dto));
    }

    [HttpPost("refresh")]
    [AllowAnonymous]
    public async Task<ActionResult<BaseResponse<LoginResponseDto>>> Refresh(CancellationToken ct)
    {
        var cookieToken = Request.Cookies[_jwtService.Options.CookieName];
        if (string.IsNullOrWhiteSpace(cookieToken))
        {
            throw new BusinessException(ErrorCodes.SessionExpired);
        }

        var principal = _jwtService.ValidateRefreshToken(cookieToken);
        if (principal == null)
        {
            throw new BusinessException(ErrorCodes.SessionExpired);
        }

        var jti = principal.FindFirst(System.IdentityModel.Tokens.Jwt.JwtRegisteredClaimNames.Jti)?.Value;
        if (string.IsNullOrWhiteSpace(jti))
        {
            throw new BusinessException(ErrorCodes.SessionExpired);
        }

        var storedToken = await _db.RefreshTokens
            .FirstOrDefaultAsync(t => t.Rt == jti && !t.IsRevoked, ct);
        if (storedToken == null || storedToken.ExpiresAt <= DateTimeOffset.UtcNow)
        {
            throw new BusinessException(ErrorCodes.SessionExpired);
        }

        var user = await _db.UserLogins
            .Include(u => u.UserInfo)
            .FirstOrDefaultAsync(u => u.Id == storedToken.UserId && !u.DeleteFlg, ct);

        if (user == null || user.UserStatusCd != "ACTIVE")
        {
            throw new BusinessException(ErrorCodes.SessionExpired);
        }

        storedToken.IsRevoked = true;
        var response = await IssueSessionAsync(user, ct);
        return Ok(BaseResponse<LoginResponseDto>.Ok(response, "Làm mới token thành công"));
    }

    [HttpPost("logout")]
    [AllowAnonymous]
    public async Task<ActionResult<BaseResponse<object>>> Logout(CancellationToken ct)
    {
        var cookieToken = Request.Cookies[_jwtService.Options.CookieName];
        if (!string.IsNullOrWhiteSpace(cookieToken))
        {
            var principal = _jwtService.ValidateRefreshToken(cookieToken);
            var jti = principal?.FindFirst(System.IdentityModel.Tokens.Jwt.JwtRegisteredClaimNames.Jti)?.Value;
            if (!string.IsNullOrWhiteSpace(jti))
            {
                var stored = await _db.RefreshTokens.FirstOrDefaultAsync(t => t.Rt == jti && !t.IsRevoked, ct);
                if (stored != null)
                {
                    stored.IsRevoked = true;
                    await _db.SaveChangesAsync(ct);
                }
            }
        }

        Response.Cookies.Delete(_jwtService.Options.CookieName, new CookieOptions
        {
            Path = _jwtService.Options.CookiePath,
            HttpOnly = true
        });

        return Ok(BaseResponse<object>.Ok(null, "Đăng xuất thành công"));
    }

    [HttpPost("forgot-password")]
    [AllowAnonymous]
    public async Task<ActionResult<BaseResponse<string>>> ForgotPassword([FromBody] ForgotPasswordRequest req, CancellationToken ct)
    {
        if (string.IsNullOrWhiteSpace(req.Email))
        {
            throw new BusinessException(ErrorCodes.ValidationError, "Email không được để trống");
        }

        var user = await _db.UserLogins.FirstOrDefaultAsync(u => u.Email == req.Email.Trim() && !u.DeleteFlg, ct);
        if (user != null)
        {
            var rawToken = Convert.ToBase64String(RandomNumberGenerator.GetBytes(32))
                .Replace("+", "-").Replace("/", "_").TrimEnd('=');
            var tokenHash = Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(rawToken))).ToLowerInvariant();

            _db.PasswordResetTokens.Add(new PasswordResetToken
            {
                UserLoginId = user.Id,
                TokenHash = tokenHash,
                ExpiresAt = DateTimeOffset.UtcNow.AddMinutes(15),
                DeleteFlg = false,
                CreatedBy = user.Username,
                CreatedDate = DateTimeOffset.UtcNow
            });
            await _db.SaveChangesAsync(ct);
        }

        return Ok(BaseResponse<string>.Ok("Nếu email tồn tại trong hệ thống, hướng dẫn đặt lại mật khẩu đã được gửi.", "Thành công"));
    }

    [HttpPost("reset-password")]
    [AllowAnonymous]
    public async Task<ActionResult<BaseResponse<string>>> ResetPassword([FromBody] ResetPasswordRequest req, CancellationToken ct)
    {
        if (string.IsNullOrWhiteSpace(req.Token) || string.IsNullOrWhiteSpace(req.NewPassword))
        {
            throw new BusinessException(ErrorCodes.PasswordResetTokenInvalid);
        }

        var tokenHash = Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(req.Token))).ToLowerInvariant();
        var resetToken = await _db.PasswordResetTokens
            .FirstOrDefaultAsync(t => t.TokenHash == tokenHash && !t.DeleteFlg && t.UsedAt == null, ct);

        if (resetToken == null)
        {
            throw new BusinessException(ErrorCodes.PasswordResetTokenInvalid);
        }
        if (resetToken.ExpiresAt <= DateTimeOffset.UtcNow)
        {
            throw new BusinessException(ErrorCodes.PasswordResetTokenExpired);
        }

        var user = await _db.UserLogins.FirstOrDefaultAsync(u => u.Id == resetToken.UserLoginId && !u.DeleteFlg, ct);
        if (user == null)
        {
            throw new BusinessException(ErrorCodes.NotFound);
        }

        user.PasswordHash = BCrypt.Net.BCrypt.HashPassword(req.NewPassword, 12);
        user.MustChangePassword = false;
        user.UpdatedDate = DateTimeOffset.UtcNow;
        resetToken.UsedAt = DateTimeOffset.UtcNow;
        await _db.SaveChangesAsync(ct);

        return Ok(BaseResponse<string>.Ok("Đặt lại mật khẩu thành công", "Đặt lại mật khẩu thành công"));
    }

    private async Task<LoginResponseDto> IssueSessionAsync(UserLogin user, CancellationToken ct)
    {
        var orgId = await _permissionService.GetPrimaryOrgIdAsync(user.Id, ct);
        var profileCompleted = user.UserInfo != null;
        var accessToken = _jwtService.GenerateAccessToken(user.Id, user.Username, user.Role, profileCompleted, orgId);
        var (refreshToken, jti) = _jwtService.GenerateRefreshToken(user.Id, user.Username, user.Role);

        _db.RefreshTokens.Add(new RefreshToken
        {
            UserId = user.Id,
            Rt = jti,
            ExpiresAt = DateTimeOffset.UtcNow.AddDays(_jwtService.Options.RefreshTokenDays),
            IsRevoked = false
        });
        await _db.SaveChangesAsync(ct);

        var isHttps = Request.IsHttps ||
            string.Equals(Request.Headers["X-Forwarded-Proto"].FirstOrDefault(), "https", StringComparison.OrdinalIgnoreCase);

        Response.Cookies.Append(_jwtService.Options.CookieName, refreshToken, new CookieOptions
        {
            HttpOnly = true,
            Secure = isHttps,
            SameSite = isHttps ? SameSiteMode.None : SameSiteMode.Lax,
            Path = _jwtService.Options.CookiePath,
            Expires = DateTimeOffset.UtcNow.AddDays(_jwtService.Options.RefreshTokenDays)
        });

        var tokenUser = new TokenUserDto(
            user.Id,
            user.Username,
            user.Email,
            user.Role,
            profileCompleted,
            user.UserInfo?.FullName,
            user.UserInfo?.FullName ?? user.Username,
            user.UserInfo?.AvatarUrl
        );

        return new LoginResponseDto(accessToken, _jwtService.Options.AccessTokenMinutes * 60L, tokenUser);
    }
}
