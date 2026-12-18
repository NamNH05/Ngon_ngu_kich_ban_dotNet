using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using EOffice.Api.Common;
using EOffice.Api.Data;
using EOffice.Api.Services;

namespace EOffice.Api.Controllers;

[ApiController]
[Route("api/v1/document-books")]
[Authorize]
public class DocumentBookController : ControllerBase
{
    private readonly EOfficeDbContext _db;
    private readonly CurrentUserService _currentUser;

    public DocumentBookController(EOfficeDbContext db, CurrentUserService currentUser)
    {
        _db = db;
        _currentUser = currentUser;
    }

    public record DocumentBookDto(
        long Id,
        string BookCode,
        string BookName,
        int Year,
        int BookLevel,
        long DocumentTypeId,
        string? DocumentTypeName,
        long OrgNodeId,
        string? OrgNodeName,
        int CurrentNumber,
        string NumberPattern,
        bool IsClosed
    );

    public record CreateDocumentBookRequest(
        string BookCode,
        string BookName,
        int Year,
        int BookLevel,
        long DocumentTypeId,
        long OrgNodeId,
        string NumberPattern
    );

    public record UpdateDocumentBookRequest(string? BookName, string? NumberPattern);

    public record AssignNumberRequest(long BookId, string EffectiveDate, long? DocumentId);

    public record AssignDocumentNumberDto(
        string DocumentNumber,
        long BookId,
        string? BookName,
        int CurrentNumber,
        string EffectiveDate,
        long? DocumentId,
        string? SignatureHash,
        string? SignedPdfPath
    );

    [HttpGet]
    public async Task<ActionResult<BaseResponse<PageResponse<DocumentBookDto>>>> List(
        [FromQuery] string? keyword,
        [FromQuery] int? year,
        [FromQuery] long? orgNodeId,
        [FromQuery] bool? isClosed,
        [FromQuery] int page = 1,
        [FromQuery] int size = 20,
        CancellationToken ct = default)
    {
        var p = Math.Max(1, page);
        var s = Math.Clamp(size, 1, 100);

        var query = _db.DocumentBooks.Where(b => !b.DeleteFlg);
        if (!string.IsNullOrWhiteSpace(keyword))
        {
            var kw = keyword.Trim().ToLower();
            query = query.Where(b => b.BookCode.ToLower().Contains(kw) || b.BookName.ToLower().Contains(kw));
        }
        if (year.HasValue) query = query.Where(b => b.BookYear == year.Value);
        if (orgNodeId.HasValue) query = query.Where(b => b.OrgNodeId == orgNodeId.Value);
        if (isClosed.HasValue) query = query.Where(b => b.IsClosed == isClosed.Value);

        var total = await query.LongCountAsync(ct);
        var items = await query.OrderByDescending(b => b.BookYear).ThenBy(b => b.Id).Skip((p - 1) * s).Take(s).ToListAsync(ct);
        var dtos = await HydrateBooksAsync(items, ct);

        return Ok(BaseResponse<PageResponse<DocumentBookDto>>.Ok(PageResponse<DocumentBookDto>.From(dtos, p - 1, s, total)));
    }

    [HttpGet("{id:long}")]
    public async Task<ActionResult<BaseResponse<DocumentBookDto>>> GetById(long id, CancellationToken ct)
    {
        var book = await _db.DocumentBooks.FirstOrDefaultAsync(b => b.Id == id && !b.DeleteFlg, ct)
            ?? throw new BusinessException(ErrorCodes.DocumentBookNotFound);
        var dtos = await HydrateBooksAsync(new List<DocumentBook> { book }, ct);
        return Ok(BaseResponse<DocumentBookDto>.Ok(dtos[0]));
    }

    [HttpPost]
    [Authorize(Roles = "ADMIN,SYSTEM_ADMIN,LEADER")]
    public async Task<ActionResult<BaseResponse<DocumentBookDto>>> Create([FromBody] CreateDocumentBookRequest req, CancellationToken ct)
    {
        var code = req.BookCode.Trim().ToUpperInvariant();
        if (await _db.DocumentBooks.AnyAsync(b => b.BookCode == code && !b.DeleteFlg, ct))
            throw new BusinessException(ErrorCodes.DocumentBookCodeExists);

        var book = new DocumentBook
        {
            BookCode = code,
            BookName = req.BookName.Trim(),
            BookYear = req.Year,
            BookLevel = req.BookLevel,
            DocumentTypeId = req.DocumentTypeId,
            OrgNodeId = req.OrgNodeId,
            CurrentNumber = 0,
            NumberPattern = string.IsNullOrWhiteSpace(req.NumberPattern) ? "{seq}/{year}/{org}" : req.NumberPattern.Trim(),
            IsClosed = false,
            DeleteFlg = false,
            CreatedBy = _currentUser.Username,
            CreatedDate = DateTimeOffset.UtcNow
        };
        _db.DocumentBooks.Add(book);
        await _db.SaveChangesAsync(ct);

        var dtos = await HydrateBooksAsync(new List<DocumentBook> { book }, ct);
        return Ok(BaseResponse<DocumentBookDto>.Ok(dtos[0], "Tạo sổ văn bản thành công"));
    }

    [HttpPut("{id:long}")]
    [Authorize(Roles = "ADMIN,SYSTEM_ADMIN,LEADER")]
    public async Task<ActionResult<BaseResponse<DocumentBookDto>>> Update(long id, [FromBody] UpdateDocumentBookRequest req, CancellationToken ct)
    {
        var book = await _db.DocumentBooks.FirstOrDefaultAsync(b => b.Id == id && !b.DeleteFlg, ct)
            ?? throw new BusinessException(ErrorCodes.DocumentBookNotFound);

        if (!string.IsNullOrWhiteSpace(req.BookName)) book.BookName = req.BookName.Trim();
        if (!string.IsNullOrWhiteSpace(req.NumberPattern)) book.NumberPattern = req.NumberPattern.Trim();
        book.UpdatedBy = _currentUser.Username;
        book.UpdatedDate = DateTimeOffset.UtcNow;

        await _db.SaveChangesAsync(ct);
        var dtos = await HydrateBooksAsync(new List<DocumentBook> { book }, ct);
        return Ok(BaseResponse<DocumentBookDto>.Ok(dtos[0], "Cập nhật sổ văn bản thành công"));
    }

    [HttpPut("{id:long}/close")]
    [Authorize(Roles = "ADMIN,SYSTEM_ADMIN,LEADER")]
    public async Task<ActionResult<BaseResponse<object>>> Close(long id, CancellationToken ct)
    {
        var book = await _db.DocumentBooks.FirstOrDefaultAsync(b => b.Id == id && !b.DeleteFlg, ct)
            ?? throw new BusinessException(ErrorCodes.DocumentBookNotFound);
        book.IsClosed = true;
        book.UpdatedBy = _currentUser.Username;
        book.UpdatedDate = DateTimeOffset.UtcNow;
        await _db.SaveChangesAsync(ct);
        return Ok(BaseResponse<object>.Ok(null, "Đã đóng sổ văn bản"));
    }

    [HttpPut("{id:long}/reopen")]
    [Authorize(Roles = "ADMIN,SYSTEM_ADMIN,LEADER")]
    public async Task<ActionResult<BaseResponse<object>>> Reopen(long id, CancellationToken ct)
    {
        var book = await _db.DocumentBooks.FirstOrDefaultAsync(b => b.Id == id && !b.DeleteFlg, ct)
            ?? throw new BusinessException(ErrorCodes.DocumentBookNotFound);
        book.IsClosed = false;
        book.UpdatedBy = _currentUser.Username;
        book.UpdatedDate = DateTimeOffset.UtcNow;
        await _db.SaveChangesAsync(ct);
        return Ok(BaseResponse<object>.Ok(null, "Đã mở lại sổ văn bản"));
    }

    [HttpDelete("{id:long}")]
    [Authorize(Roles = "ADMIN,SYSTEM_ADMIN,LEADER")]
    public async Task<ActionResult<BaseResponse<object>>> Delete(long id, CancellationToken ct)
    {
        var book = await _db.DocumentBooks.FirstOrDefaultAsync(b => b.Id == id && !b.DeleteFlg, ct)
            ?? throw new BusinessException(ErrorCodes.DocumentBookNotFound);
        book.DeleteFlg = true;
        book.UpdatedBy = _currentUser.Username;
        book.UpdatedDate = DateTimeOffset.UtcNow;
        await _db.SaveChangesAsync(ct);
        return Ok(BaseResponse<object>.Ok(null, "Xóa sổ văn bản thành công"));
    }

    [HttpPost("assign-number")]
    public async Task<ActionResult<BaseResponse<AssignDocumentNumberDto>>> AssignNumber([FromBody] AssignNumberRequest req, CancellationToken ct)
    {
        var book = await _db.DocumentBooks.FirstOrDefaultAsync(b => b.Id == req.BookId && !b.DeleteFlg, ct)
            ?? throw new BusinessException(ErrorCodes.DocumentBookNotFound);
        if (book.IsClosed)
            throw new BusinessException(ErrorCodes.DocumentBookClosed);

        book.CurrentNumber += 1;
        var org = await _db.OrgNodes.FirstOrDefaultAsync(o => o.Id == book.OrgNodeId, ct);
        var docNum = FormatNumber(book.NumberPattern, book.CurrentNumber, book.BookYear, org?.Code ?? "EPU");

        if (req.DocumentId.HasValue)
        {
            var doc = await _db.Documents.FirstOrDefaultAsync(d => d.Id == req.DocumentId.Value && !d.DeleteFlg, ct)
                ?? throw new BusinessException(ErrorCodes.DocumentNotFound);
            doc.OfficialNumber = docNum;
            doc.DocumentBookId = book.Id;
            if (DateTimeOffset.TryParse(req.EffectiveDate, out var eff)) doc.EffectiveDate = eff.ToUniversalTime();
            doc.UpdatedBy = _currentUser.Username;
            doc.UpdatedDate = DateTimeOffset.UtcNow;
        }

        await _db.SaveChangesAsync(ct);

        return Ok(BaseResponse<AssignDocumentNumberDto>.Ok(new AssignDocumentNumberDto(
            docNum,
            book.Id,
            book.BookName,
            book.CurrentNumber,
            req.EffectiveDate,
            req.DocumentId,
            null,
            null
        ), "Cấp số văn bản thành công"));
    }

    [HttpGet("{id:long}/assigned-documents")]
    public async Task<ActionResult<BaseResponse<PageResponse<DocumentDto>>>> AssignedDocuments(
        long id, [FromQuery] int page = 0, [FromQuery] int size = 20, CancellationToken ct = default)
    {
        var p = Math.Max(0, page);
        var s = Math.Clamp(size, 1, 100);
        var query = _db.Documents.Where(d => !d.DeleteFlg && d.DocumentBookId == id);
        var total = await query.LongCountAsync(ct);
        var docs = await query.OrderByDescending(d => d.IssueDate ?? d.CreatedDate).Skip(p * s).Take(s).ToListAsync(ct);
        var dtos = await DocumentMapper.ToDtosAsync(_db, docs, ct);
        return Ok(BaseResponse<PageResponse<DocumentDto>>.Ok(PageResponse<DocumentDto>.From(dtos, p, s, total)));
    }

    public static string FormatNumber(string pattern, int seq, int year, string orgCode)
    {
        return pattern
            .Replace("{seq}", seq.ToString())
            .Replace("{number}", seq.ToString())
            .Replace("{year}", year.ToString())
            .Replace("{org}", orgCode);
    }

    private async Task<List<DocumentBookDto>> HydrateBooksAsync(List<DocumentBook> books, CancellationToken ct)
    {
        if (books.Count == 0) return new List<DocumentBookDto>();
        var orgIds = books.Select(b => b.OrgNodeId).Distinct().ToList();
        var typeIds = books.Select(b => b.DocumentTypeId).Distinct().ToList();
        var orgs = await _db.OrgNodes.Where(o => orgIds.Contains(o.Id)).ToDictionaryAsync(o => o.Id, o => o.NameVn, ct);
        var types = await _db.DictionaryItems.Where(d => typeIds.Contains(d.Id)).ToDictionaryAsync(d => d.Id, d => d.NameVn, ct);

        return books.Select(b => new DocumentBookDto(
            b.Id,
            b.BookCode,
            b.BookName,
            b.BookYear,
            b.BookLevel,
            b.DocumentTypeId,
            types.TryGetValue(b.DocumentTypeId, out var tn) ? tn : null,
            b.OrgNodeId,
            orgs.TryGetValue(b.OrgNodeId, out var on) ? on : null,
            b.CurrentNumber,
            b.NumberPattern,
            b.IsClosed
        )).ToList();
    }
}
