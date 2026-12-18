using System.Security.Cryptography;
using System.Text.Json;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using EOffice.Api.Common;
using EOffice.Api.Data;
using EOffice.Api.Services;

namespace EOffice.Api.Controllers;

[ApiController]
[Route("api/v1/file-storage")]
[Authorize]
public class FileStorageController : ControllerBase
{
    private readonly EOfficeDbContext _db;
    private readonly CurrentUserService _currentUser;
    private readonly string _storageBasePath;

    public FileStorageController(EOfficeDbContext db, CurrentUserService currentUser, IConfiguration config)
    {
        _db = db;
        _currentUser = currentUser;
        _storageBasePath = config["Storage:BasePath"] ?? "./uploads";
    }

    public record StoredFileItemDto(
        long Id,
        string FileId,
        string Provider,
        string? OriginalFileName,
        string? ContentType,
        long? SizeBytes,
        string? Sha256Checksum,
        string? StoragePath,
        object? Metadata,
        DateTimeOffset CreatedDate,
        string? CreatedBy
    );

    [HttpGet]
    public async Task<ActionResult<BaseResponse<PageResponse<StoredFileItemDto>>>> List(
        [FromQuery] string? keyword,
        [FromQuery] string? provider,
        [FromQuery] int page = 1,
        [FromQuery] int size = 20,
        CancellationToken ct = default)
    {
        var p = Math.Max(1, page);
        var s = Math.Clamp(size, 1, 100);

        var query = _db.FileStorageMetadatas.Where(f => !f.DeleteFlg);
        if (!string.IsNullOrWhiteSpace(provider))
            query = query.Where(f => f.Provider == provider.Trim());
        if (!string.IsNullOrWhiteSpace(keyword))
        {
            var kw = keyword.Trim().ToLower();
            query = query.Where(f => (f.OriginalFileName != null && f.OriginalFileName.ToLower().Contains(kw)) || f.FileId.ToLower().Contains(kw));
        }

        var total = await query.LongCountAsync(ct);
        var items = await query.OrderByDescending(f => f.CreatedDate).Skip((p - 1) * s).Take(s).ToListAsync(ct);

        return Ok(BaseResponse<PageResponse<StoredFileItemDto>>.Ok(
            PageResponse<StoredFileItemDto>.From(items.Select(ToDto).ToList(), p - 1, s, total)));
    }

    [HttpGet("{fileId}")]
    [HttpGet("{fileId}/detail")]
    public async Task<ActionResult<BaseResponse<StoredFileItemDto>>> Detail(string fileId, CancellationToken ct)
    {
        var item = await _db.FileStorageMetadatas.FirstOrDefaultAsync(f => f.FileId == fileId && !f.DeleteFlg, ct)
            ?? throw new BusinessException(ErrorCodes.NotFound, "Không tìm thấy tệp");
        return Ok(BaseResponse<StoredFileItemDto>.Ok(ToDto(item)));
    }

    [HttpGet("{fileId}/download")]
    public async Task<IActionResult> Download(string fileId, CancellationToken ct)
    {
        var item = await _db.FileStorageMetadatas.FirstOrDefaultAsync(f => f.FileId == fileId && !f.DeleteFlg, ct)
            ?? throw new BusinessException(ErrorCodes.NotFound, "Không tìm thấy tệp");

        if (string.IsNullOrWhiteSpace(item.StoragePath) || !System.IO.File.Exists(item.StoragePath))
            throw new BusinessException(ErrorCodes.NotFound, "File vật lý không tồn tại");

        var bytes = await System.IO.File.ReadAllBytesAsync(item.StoragePath, ct);
        return File(bytes, item.ContentType ?? "application/octet-stream", item.OriginalFileName ?? item.FileId);
    }

    [HttpPost("upload")]
    [RequestSizeLimit(26_214_400)]
    public async Task<ActionResult<BaseResponse<StoredFileItemDto>>> Upload(
        IFormFile file,
        [FromForm] string? provider = "filesystem",
        [FromForm] string? metadata = null,
        CancellationToken ct = default)
    {
        if (file == null || file.Length == 0)
            throw new BusinessException(ErrorCodes.BadRequest, "File không hợp lệ");

        var dir = Path.Combine(_storageBasePath, "files");
        Directory.CreateDirectory(dir);

        var fileId = Guid.NewGuid().ToString("N");
        var ext = Path.GetExtension(file.FileName);
        var path = Path.Combine(dir, fileId + ext);

        string sha256;
        await using (var fs = System.IO.File.Create(path))
        {
            await file.CopyToAsync(fs, ct);
        }
        await using (var rs = System.IO.File.OpenRead(path))
        {
            sha256 = Convert.ToHexString(await SHA256.HashDataAsync(rs, ct)).ToLowerInvariant();
        }

        var entity = new FileStorageMetadata
        {
            Provider = string.IsNullOrWhiteSpace(provider) ? "filesystem" : provider.Trim(),
            FileId = fileId,
            OriginalFileName = file.FileName,
            ContentType = file.ContentType,
            SizeBytes = file.Length,
            Sha256Checksum = sha256,
            StoragePath = path,
            Metadata = string.IsNullOrWhiteSpace(metadata) ? null : metadata,
            DeleteFlg = false,
            CreatedBy = _currentUser.Username,
            CreatedDate = DateTimeOffset.UtcNow
        };
        _db.FileStorageMetadatas.Add(entity);
        await _db.SaveChangesAsync(ct);

        return Ok(BaseResponse<StoredFileItemDto>.Ok(ToDto(entity), "Tải tệp lên thành công"));
    }

    [HttpPut("{fileId}")]
    public async Task<ActionResult<BaseResponse<StoredFileItemDto>>> Update(string fileId, IFormFile? file, [FromForm] string? metadata, CancellationToken ct)
    {
        var entity = await _db.FileStorageMetadatas.FirstOrDefaultAsync(f => f.FileId == fileId && !f.DeleteFlg, ct)
            ?? throw new BusinessException(ErrorCodes.NotFound);

        if (file != null && file.Length > 0)
        {
            var dir = Path.Combine(_storageBasePath, "files");
            Directory.CreateDirectory(dir);
            var ext = Path.GetExtension(file.FileName);
            var path = Path.Combine(dir, fileId + ext);
            await using (var fs = System.IO.File.Create(path))
            {
                await file.CopyToAsync(fs, ct);
            }
            await using (var rs = System.IO.File.OpenRead(path))
            {
                entity.Sha256Checksum = Convert.ToHexString(await SHA256.HashDataAsync(rs, ct)).ToLowerInvariant();
            }
            entity.OriginalFileName = file.FileName;
            entity.ContentType = file.ContentType;
            entity.SizeBytes = file.Length;
            entity.StoragePath = path;
        }
        if (!string.IsNullOrWhiteSpace(metadata)) entity.Metadata = metadata;
        entity.UpdatedBy = _currentUser.Username;
        entity.UpdatedDate = DateTimeOffset.UtcNow;

        await _db.SaveChangesAsync(ct);
        return Ok(BaseResponse<StoredFileItemDto>.Ok(ToDto(entity), "Cập nhật tệp thành công"));
    }

    [HttpDelete("{fileId}")]
    public async Task<ActionResult<BaseResponse<object>>> Delete(string fileId, CancellationToken ct)
    {
        var entity = await _db.FileStorageMetadatas.FirstOrDefaultAsync(f => f.FileId == fileId && !f.DeleteFlg, ct)
            ?? throw new BusinessException(ErrorCodes.NotFound);
        entity.DeleteFlg = true;
        entity.UpdatedBy = _currentUser.Username;
        entity.UpdatedDate = DateTimeOffset.UtcNow;
        await _db.SaveChangesAsync(ct);
        return Ok(BaseResponse<object>.Ok(null, "Xóa tệp thành công"));
    }

    [HttpDelete("batch")]
    public async Task<ActionResult<BaseResponse<object>>> BatchDelete([FromBody] List<string> fileIds, CancellationToken ct)
    {
        if (fileIds == null || fileIds.Count == 0) return Ok(BaseResponse<object>.Ok(null));
        var items = await _db.FileStorageMetadatas.Where(f => fileIds.Contains(f.FileId) && !f.DeleteFlg).ToListAsync(ct);
        foreach (var item in items)
        {
            item.DeleteFlg = true;
            item.UpdatedBy = _currentUser.Username;
            item.UpdatedDate = DateTimeOffset.UtcNow;
        }
        await _db.SaveChangesAsync(ct);
        return Ok(BaseResponse<object>.Ok(null, $"Đã xóa {items.Count} tệp"));
    }

    private static StoredFileItemDto ToDto(FileStorageMetadata f)
    {
        object? metaObj = null;
        if (!string.IsNullOrWhiteSpace(f.Metadata))
        {
            try { metaObj = JsonSerializer.Deserialize<object>(f.Metadata); } catch { metaObj = f.Metadata; }
        }
        return new StoredFileItemDto(
            f.Id, f.FileId, f.Provider, f.OriginalFileName, f.ContentType, f.SizeBytes,
            f.Sha256Checksum, f.StoragePath, metaObj, f.CreatedDate, f.CreatedBy
        );
    }
}
