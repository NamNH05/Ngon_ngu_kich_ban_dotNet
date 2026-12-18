using System.Security.Cryptography;
using System.Security.Cryptography.X509Certificates;
using System.Text;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using EOffice.Api.Common;
using EOffice.Api.Data;

namespace EOffice.Api.Controllers;

[ApiController]
[Route("api/v1/admin/pki/ca")]
[Authorize(Roles = "SYSTEM_ADMIN,ADMIN")]
public class AdminPkiController : ControllerBase
{
    private readonly EOfficeDbContext _db;

    public AdminPkiController(EOfficeDbContext db)
    {
        _db = db;
    }

    public record PkiDiagnosticsDto(string? Reason, bool CaRecordExists, bool HasSigningHistory);

    public record PkiCaStatusResponseDto(
        string State,
        bool CanInitialize,
        string? Subject,
        string? FingerprintSha256,
        DateTimeOffset? NotBefore,
        DateTimeOffset? NotAfter,
        PkiDiagnosticsDto Diagnostics
    );

    [HttpGet("status")]
    public async Task<ActionResult<BaseResponse<PkiCaStatusResponseDto>>> Status(CancellationToken ct)
    {
        var ca = await _db.PkiCas.OrderByDescending(c => c.Id).FirstOrDefaultAsync(ct);
        var hasHistory = await _db.DocumentWorkflowLogs.AnyAsync(l => l.SignatureHash != null, ct);

        if (ca == null)
        {
            return Ok(BaseResponse<PkiCaStatusResponseDto>.Ok(new PkiCaStatusResponseDto(
                "NOT_INITIALIZED",
                true,
                null,
                null,
                null,
                null,
                new PkiDiagnosticsDto("Chưa khởi tạo Root CA", false, hasHistory)
            )));
        }

        using var cert = X509Certificate2.CreateFromPem(ca.CertificatePem);
        var now = DateTimeOffset.UtcNow;
        var expired = now > cert.NotAfter.ToUniversalTime();

        return Ok(BaseResponse<PkiCaStatusResponseDto>.Ok(new PkiCaStatusResponseDto(
            expired ? "EXPIRED" : "READY",
            expired,
            cert.Subject,
            ca.FingerprintSha256,
            cert.NotBefore.ToUniversalTime(),
            cert.NotAfter.ToUniversalTime(),
            new PkiDiagnosticsDto(expired ? "Chứng thư số CA đã hết hạn" : "Root CA sẵn sàng", true, hasHistory)
        )));
    }

    [HttpPost("initialize")]
    public async Task<ActionResult<BaseResponse<PkiCaStatusResponseDto>>> Initialize(CancellationToken ct)
    {
        var existing = await _db.PkiCas.FirstOrDefaultAsync(c => c.Status == "ACTIVE", ct);
        if (existing != null)
        {
            return await Status(ct);
        }

        using var rsa = RSA.Create(2048);
        var req = new CertificateRequest("CN=EOffice Root CA, O=EPU EOffice, C=VN", rsa, HashAlgorithmName.SHA256, RSASignaturePadding.Pkcs1);
        req.CertificateExtensions.Add(new X509BasicConstraintsExtension(true, false, 0, true));
        req.CertificateExtensions.Add(new X509KeyUsageExtension(X509KeyUsageFlags.KeyCertSign | X509KeyUsageFlags.CrlSign | X509KeyUsageFlags.DigitalSignature, true));

        var notBefore = DateTimeOffset.UtcNow.AddMinutes(-5);
        var notAfter = notBefore.AddYears(10);
        using var cert = req.CreateSelfSigned(notBefore, notAfter);

        var certPem = cert.ExportCertificatePem();
        var pfxBytes = cert.Export(X509ContentType.Pfx, "changeit");
        var fingerprint = Convert.ToHexString(SHA256.HashData(cert.RawData)).ToLowerInvariant();
        var nonce = RandomNumberGenerator.GetBytes(12);

        var ca = new PkiCa
        {
            Status = "ACTIVE",
            CertificatePem = certPem,
            KeystoreEncrypted = pfxBytes,
            EncryptionNonce = nonce,
            EncryptionKeyId = "local-dev",
            FingerprintSha256 = fingerprint,
            CreatedAt = DateTimeOffset.UtcNow
        };

        _db.PkiCas.Add(ca);
        await _db.SaveChangesAsync(ct);

        return Ok(BaseResponse<PkiCaStatusResponseDto>.Ok(new PkiCaStatusResponseDto(
            "READY",
            false,
            cert.Subject,
            fingerprint,
            cert.NotBefore.ToUniversalTime(),
            cert.NotAfter.ToUniversalTime(),
            new PkiDiagnosticsDto("Đã khởi tạo Root CA thành công", true, false)
        ), "Khởi tạo Root CA thành công"));
    }
}
