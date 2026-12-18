using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text;
using Microsoft.IdentityModel.Tokens;

namespace EOffice.Api.Services;

public class JwtOptions
{
    public string Issuer { get; set; } = "eoffice-be";
    public string SecretKey { get; set; } = "eoffice-be-jwt-secret-fixed-for-all-environments-2026";
    public int AccessTokenMinutes { get; set; } = 15;
    public int RefreshTokenDays { get; set; } = 30;
    public string CookieName { get; set; } = "refresh_token";
    public string CookiePath { get; set; } = "/api/v1/auth";
}

public class JwtService
{
    private readonly JwtOptions _options;
    private readonly SymmetricSecurityKey _signingKey;

    public JwtService(IConfiguration configuration)
    {
        _options = configuration.GetSection("Jwt").Get<JwtOptions>() ?? new JwtOptions();
        var keyBytes = Encoding.UTF8.GetBytes(_options.SecretKey);
        if (keyBytes.Length < 32)
        {
            Array.Resize(ref keyBytes, 32);
        }
        _signingKey = new SymmetricSecurityKey(keyBytes);
    }

    public JwtOptions Options => _options;

    public SymmetricSecurityKey SigningKey => _signingKey;

    public string GenerateAccessToken(long userId, string username, string role, bool profileCompleted, long? orgId = null)
    {
        var now = DateTime.UtcNow;
        var claims = new List<Claim>
        {
            new(JwtRegisteredClaimNames.Sub, userId.ToString()),
            new(JwtRegisteredClaimNames.Jti, Guid.NewGuid().ToString()),
            new("username", username),
            new("role", role),
            new(ClaimTypes.Role, role),
            new(ClaimTypes.NameIdentifier, userId.ToString()),
            new(ClaimTypes.Name, username),
            new("token_type", "access"),
            new("profileCompleted", profileCompleted ? "true" : "false")
        };

        if (orgId.HasValue)
        {
            claims.Add(new Claim("orgId", orgId.Value.ToString()));
        }

        var creds = new SigningCredentials(_signingKey, SecurityAlgorithms.HmacSha256);
        var token = new JwtSecurityToken(
            issuer: _options.Issuer,
            audience: null,
            claims: claims,
            notBefore: now,
            expires: now.AddMinutes(_options.AccessTokenMinutes),
            signingCredentials: creds
        );

        return new JwtSecurityTokenHandler().WriteToken(token);
    }

    public (string Token, string Jti) GenerateRefreshToken(long userId, string username, string role)
    {
        var now = DateTime.UtcNow;
        var jti = Guid.NewGuid().ToString();
        var claims = new List<Claim>
        {
            new(JwtRegisteredClaimNames.Sub, userId.ToString()),
            new(JwtRegisteredClaimNames.Jti, jti),
            new("username", username),
            new("role", role),
            new("token_type", "refresh")
        };

        var creds = new SigningCredentials(_signingKey, SecurityAlgorithms.HmacSha256);
        var token = new JwtSecurityToken(
            issuer: _options.Issuer,
            audience: null,
            claims: claims,
            notBefore: now,
            expires: now.AddDays(_options.RefreshTokenDays),
            signingCredentials: creds
        );

        return (new JwtSecurityTokenHandler().WriteToken(token), jti);
    }

    public ClaimsPrincipal? ValidateRefreshToken(string token)
    {
        try
        {
            var handler = new JwtSecurityTokenHandler();
            var principal = handler.ValidateToken(token, new TokenValidationParameters
            {
                ValidateIssuer = true,
                ValidIssuer = _options.Issuer,
                ValidateAudience = false,
                ValidateLifetime = true,
                IssuerSigningKey = _signingKey,
                ClockSkew = TimeSpan.FromSeconds(30)
            }, out _);

            var tokenType = principal.FindFirst("token_type")?.Value;
            if (tokenType != "refresh") return null;
            return principal;
        }
        catch
        {
            return null;
        }
    }
}
