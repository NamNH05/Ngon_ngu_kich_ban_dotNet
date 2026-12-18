using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using EOffice.Api.Common;
using EOffice.Api.Data;
using EOffice.Api.Services;

namespace EOffice.Api.Controllers;

[ApiController]
[Route("api/v1/dictionary-items")]
[Authorize]
public class DictionaryItemController : ControllerBase
{
    private readonly EOfficeDbContext _db;
    private readonly CurrentUserService _currentUser;

    public DictionaryItemController(EOfficeDbContext db, CurrentUserService currentUser)
    {
        _db = db;
        _currentUser = currentUser;
    }

    public record DictionaryItemDto(long Id, string GroupCd, string ItemCd, string NameVn, string? NameEn, int DisplayOrder, bool ActiveFlg);
    public record CreateDictionaryItemRequest(string GroupCd, string ItemCd, string NameVn, string? NameEn, int? DisplayOrder, bool? ActiveFlg);
    public record UpdateDictionaryItemRequest(string? NameVn, string? NameEn, int? DisplayOrder, bool? ActiveFlg);
    public record BatchDeleteRequest(List<long> Ids);

    [HttpGet]
    public async Task<ActionResult<BaseResponse<PageResponse<DictionaryItemDto>>>> List(
        [FromQuery] string? groupCd,
        [FromQuery] string? itemCd,
        [FromQuery] string? nameVn,
        [FromQuery] string? nameEn,
        [FromQuery] bool? activeFlg,
        [FromQuery] int page = 1,
        [FromQuery] int size = 20,
        [FromQuery] string? sortBy = null,
        [FromQuery] string? sortDirection = "ASC",
        CancellationToken ct = default)
    {
        var p = Math.Max(1, page);
        var s = Math.Clamp(size, 1, 100);

        var query = _db.DictionaryItems.Where(d => !d.DeleteFlg);
        if (!string.IsNullOrWhiteSpace(groupCd)) query = query.Where(d => d.GroupCd == groupCd.Trim());
        if (!string.IsNullOrWhiteSpace(itemCd)) query = query.Where(d => d.ItemCd.ToLower().Contains(itemCd.Trim().ToLower()));
        if (!string.IsNullOrWhiteSpace(nameVn)) query = query.Where(d => d.NameVn.ToLower().Contains(nameVn.Trim().ToLower()));
        if (!string.IsNullOrWhiteSpace(nameEn)) query = query.Where(d => d.NameEn.ToLower().Contains(nameEn.Trim().ToLower()));
        if (activeFlg.HasValue) query = query.Where(d => d.ActiveFlg == activeFlg.Value);

        var total = await query.LongCountAsync(ct);
        var asc = !string.Equals(sortDirection, "DESC", StringComparison.OrdinalIgnoreCase);

        query = sortBy?.ToLowerInvariant() switch
        {
            "groupcd" => asc ? query.OrderBy(d => d.GroupCd) : query.OrderByDescending(d => d.GroupCd),
            "itemcd" => asc ? query.OrderBy(d => d.ItemCd) : query.OrderByDescending(d => d.ItemCd),
            "displayorder" => asc ? query.OrderBy(d => d.DisplayOrder) : query.OrderByDescending(d => d.DisplayOrder),
            _ => asc ? query.OrderBy(d => d.GroupCd).ThenBy(d => d.DisplayOrder).ThenBy(d => d.Id) : query.OrderByDescending(d => d.Id)
        };

        var items = await query.Skip((p - 1) * s).Take(s).Select(d => ToDto(d)).ToListAsync(ct);
        return Ok(BaseResponse<PageResponse<DictionaryItemDto>>.Ok(PageResponse<DictionaryItemDto>.From(items, p - 1, s, total)));
    }

    [HttpGet("{id:long}")]
    public async Task<ActionResult<BaseResponse<DictionaryItemDto>>> GetById(long id, CancellationToken ct)
    {
        var item = await _db.DictionaryItems.FirstOrDefaultAsync(d => d.Id == id && !d.DeleteFlg, ct)
            ?? throw new BusinessException(ErrorCodes.NotFound);
        return Ok(BaseResponse<DictionaryItemDto>.Ok(ToDto(item)));
    }

    [HttpGet("lookup-by-groups")]
    public async Task<ActionResult<BaseResponse<List<DictionaryItemDto>>>> LookupByGroups([FromQuery] string groups, CancellationToken ct)
    {
        if (string.IsNullOrWhiteSpace(groups))
        {
            return Ok(BaseResponse<List<DictionaryItemDto>>.Ok(new List<DictionaryItemDto>()));
        }

        var groupList = groups.Split(',', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries).ToList();
        var items = await _db.DictionaryItems
            .Where(d => !d.DeleteFlg && d.ActiveFlg && groupList.Contains(d.GroupCd))
            .OrderBy(d => d.GroupCd)
            .ThenBy(d => d.DisplayOrder)
            .ThenBy(d => d.Id)
            .Select(d => ToDto(d))
            .ToListAsync(ct);

        return Ok(BaseResponse<List<DictionaryItemDto>>.Ok(items));
    }

    [HttpPost]
    [Authorize(Roles = "ADMIN,SYSTEM_ADMIN")]
    public async Task<ActionResult<BaseResponse<DictionaryItemDto>>> Create([FromBody] CreateDictionaryItemRequest req, CancellationToken ct)
    {
        var groupCd = req.GroupCd.Trim().ToUpperInvariant();
        var itemCd = req.ItemCd.Trim().ToUpperInvariant();

        if (await _db.DictionaryItems.AnyAsync(d => d.GroupCd == groupCd && d.ItemCd == itemCd && !d.DeleteFlg, ct))
        {
            throw new BusinessException(ErrorCodes.DictionaryItemAlreadyExists);
        }

        var item = new DictionaryItem
        {
            GroupCd = groupCd,
            ItemCd = itemCd,
            NameVn = req.NameVn.Trim(),
            NameEn = string.IsNullOrWhiteSpace(req.NameEn) ? req.NameVn.Trim() : req.NameEn.Trim(),
            DisplayOrder = req.DisplayOrder ?? 0,
            ActiveFlg = req.ActiveFlg ?? true,
            DeleteFlg = false,
            CreatedBy = _currentUser.Username,
            CreatedDate = DateTimeOffset.UtcNow
        };
        _db.DictionaryItems.Add(item);
        await _db.SaveChangesAsync(ct);

        return Ok(BaseResponse<DictionaryItemDto>.Ok(ToDto(item), "Tạo mục từ điển thành công"));
    }

    [HttpPut("{id:long}")]
    [Authorize(Roles = "ADMIN,SYSTEM_ADMIN")]
    public async Task<ActionResult<BaseResponse<DictionaryItemDto>>> Update(long id, [FromBody] UpdateDictionaryItemRequest req, CancellationToken ct)
    {
        var item = await _db.DictionaryItems.FirstOrDefaultAsync(d => d.Id == id && !d.DeleteFlg, ct)
            ?? throw new BusinessException(ErrorCodes.NotFound);

        if (!string.IsNullOrWhiteSpace(req.NameVn)) item.NameVn = req.NameVn.Trim();
        if (!string.IsNullOrWhiteSpace(req.NameEn)) item.NameEn = req.NameEn.Trim();
        if (req.DisplayOrder.HasValue) item.DisplayOrder = req.DisplayOrder.Value;
        if (req.ActiveFlg.HasValue) item.ActiveFlg = req.ActiveFlg.Value;
        item.UpdatedBy = _currentUser.Username;
        item.UpdatedDate = DateTimeOffset.UtcNow;

        await _db.SaveChangesAsync(ct);
        return Ok(BaseResponse<DictionaryItemDto>.Ok(ToDto(item), "Cập nhật thành công"));
    }

    [HttpDelete("{id:long}")]
    [Authorize(Roles = "ADMIN,SYSTEM_ADMIN")]
    public async Task<ActionResult<BaseResponse<string>>> Delete(long id, CancellationToken ct)
    {
        var item = await _db.DictionaryItems.FirstOrDefaultAsync(d => d.Id == id && !d.DeleteFlg, ct)
            ?? throw new BusinessException(ErrorCodes.NotFound);
        item.DeleteFlg = true;
        item.UpdatedBy = _currentUser.Username;
        item.UpdatedDate = DateTimeOffset.UtcNow;
        await _db.SaveChangesAsync(ct);
        return Ok(BaseResponse<string>.Ok("Xóa thành công", "Xóa thành công"));
    }

    [HttpPost("batch-delete")]
    [Authorize(Roles = "ADMIN,SYSTEM_ADMIN")]
    public async Task<ActionResult<BaseResponse<int>>> BatchDelete([FromBody] BatchDeleteRequest req, CancellationToken ct)
    {
        if (req.Ids == null || req.Ids.Count == 0)
            return Ok(BaseResponse<int>.Ok(0));

        var items = await _db.DictionaryItems.Where(d => req.Ids.Contains(d.Id) && !d.DeleteFlg).ToListAsync(ct);
        foreach (var item in items)
        {
            item.DeleteFlg = true;
            item.UpdatedBy = _currentUser.Username;
            item.UpdatedDate = DateTimeOffset.UtcNow;
        }
        await _db.SaveChangesAsync(ct);
        return Ok(BaseResponse<int>.Ok(items.Count, $"Đã xóa {items.Count} mục"));
    }

    private static DictionaryItemDto ToDto(DictionaryItem d) =>
        new(d.Id, d.GroupCd, d.ItemCd, d.NameVn, d.NameEn, d.DisplayOrder, d.ActiveFlg);
}
