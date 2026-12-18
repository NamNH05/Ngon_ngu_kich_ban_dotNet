using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using EOffice.Api.Common;
using EOffice.Api.Data;
using EOffice.Api.Services;

namespace EOffice.Api.Controllers;

[ApiController]
[Route("api/v1/org-nodes")]
[Authorize]
public class OrgNodeController : ControllerBase
{
    private readonly EOfficeDbContext _db;
    private readonly CurrentUserService _currentUser;

    public OrgNodeController(EOfficeDbContext db, CurrentUserService currentUser)
    {
        _db = db;
        _currentUser = currentUser;
    }

    public class OrgNodeDto
    {
        public long Id { get; set; }
        public long? ParentId { get; set; }
        public string Code { get; set; } = string.Empty;
        public string NameVn { get; set; } = string.Empty;
        public string? NameEn { get; set; }
        public string TypeCd { get; set; } = string.Empty;
        public int? OrgOrder { get; set; }
        public List<OrgNodeDto>? Children { get; set; }
    }

    public record CreateOrgNodeRequest(long? ParentId, string Code, string NameVn, string? NameEn, string? TypeCd, int? OrgOrder);
    public record UpdateOrgNodeRequest(string NameVn, string? NameEn, long? ParentId, int? OrgOrder);

    [HttpGet]
    public async Task<ActionResult<BaseResponse<List<OrgNodeDto>>>> List(
        [FromQuery] string? code,
        [FromQuery] string? nameVn,
        [FromQuery] string? typeCd,
        CancellationToken ct)
    {
        var query = _db.OrgNodes.Where(o => !o.DeleteFlg);
        if (!string.IsNullOrWhiteSpace(code))
            query = query.Where(o => o.Code.ToLower().Contains(code.Trim().ToLower()));
        if (!string.IsNullOrWhiteSpace(nameVn))
            query = query.Where(o => o.NameVn.ToLower().Contains(nameVn.Trim().ToLower()));
        if (!string.IsNullOrWhiteSpace(typeCd))
            query = query.Where(o => o.TypeCd == typeCd.Trim());

        var items = await query.OrderBy(o => o.OrgOrder ?? 999).ThenBy(o => o.Id).ToListAsync(ct);
        return Ok(BaseResponse<List<OrgNodeDto>>.Ok(items.Select(ToDto).ToList()));
    }

    [HttpGet("roots")]
    public async Task<ActionResult<BaseResponse<List<OrgNodeDto>>>> Roots(CancellationToken ct)
    {
        var all = await _db.OrgNodes.Where(o => !o.DeleteFlg).OrderBy(o => o.OrgOrder ?? 999).ThenBy(o => o.Id).ToListAsync(ct);
        var map = all.ToDictionary(o => o.Id, ToDto);
        var roots = new List<OrgNodeDto>();

        foreach (var node in all)
        {
            var dto = map[node.Id];
            dto.Children ??= new List<OrgNodeDto>();
            if (node.ParentId.HasValue && map.TryGetValue(node.ParentId.Value, out var parent))
            {
                parent.Children ??= new List<OrgNodeDto>();
                parent.Children.Add(dto);
            }
            else
            {
                roots.Add(dto);
            }
        }

        return Ok(BaseResponse<List<OrgNodeDto>>.Ok(roots));
    }

    [HttpGet("{id:long}")]
    public async Task<ActionResult<BaseResponse<OrgNodeDto>>> GetById(long id, CancellationToken ct)
    {
        var node = await _db.OrgNodes.FirstOrDefaultAsync(o => o.Id == id && !o.DeleteFlg, ct)
            ?? throw new BusinessException(ErrorCodes.OrgNodeNotFound);
        return Ok(BaseResponse<OrgNodeDto>.Ok(ToDto(node)));
    }

    [HttpGet("{id:long}/children")]
    public async Task<ActionResult<BaseResponse<List<OrgNodeDto>>>> Children(long id, CancellationToken ct)
    {
        var children = await _db.OrgNodes
            .Where(o => !o.DeleteFlg && o.ParentId == id)
            .OrderBy(o => o.OrgOrder ?? 999).ThenBy(o => o.Id)
            .ToListAsync(ct);
        return Ok(BaseResponse<List<OrgNodeDto>>.Ok(children.Select(ToDto).ToList()));
    }

    [HttpPost]
    [Authorize(Roles = "ADMIN,SYSTEM_ADMIN")]
    public async Task<ActionResult<BaseResponse<OrgNodeDto>>> Create([FromBody] CreateOrgNodeRequest req, CancellationToken ct)
    {
        if (string.IsNullOrWhiteSpace(req.Code) || string.IsNullOrWhiteSpace(req.NameVn))
        {
            throw new BusinessException(ErrorCodes.ValidationError, "Mã đơn vị và tên đơn vị không được để trống");
        }

        var code = req.Code.Trim().ToUpperInvariant();
        if (await _db.OrgNodes.AnyAsync(o => o.Code == code && !o.DeleteFlg, ct))
        {
            throw new BusinessException(ErrorCodes.OrgNodeCodeExists);
        }

        if (req.ParentId.HasValue && !await _db.OrgNodes.AnyAsync(o => o.Id == req.ParentId.Value && !o.DeleteFlg, ct))
        {
            throw new BusinessException(ErrorCodes.OrgNodeParentNotFound);
        }

        var node = new OrgNode
        {
            ParentId = req.ParentId,
            Code = code,
            NameVn = req.NameVn.Trim(),
            NameEn = string.IsNullOrWhiteSpace(req.NameEn) ? req.NameVn.Trim() : req.NameEn.Trim(),
            TypeCd = string.IsNullOrWhiteSpace(req.TypeCd) ? "DEPARTMENT" : req.TypeCd.Trim().ToUpperInvariant(),
            OrgOrder = req.OrgOrder ?? 1,
            DeleteFlg = false,
            CreatedBy = _currentUser.Username,
            CreatedDate = DateTimeOffset.UtcNow
        };
        _db.OrgNodes.Add(node);
        await _db.SaveChangesAsync(ct);

        return Ok(BaseResponse<OrgNodeDto>.Ok(ToDto(node), "Tạo đơn vị thành công"));
    }

    [HttpPut("{id:long}")]
    [Authorize(Roles = "ADMIN,SYSTEM_ADMIN")]
    public async Task<ActionResult<BaseResponse<OrgNodeDto>>> Update(long id, [FromBody] UpdateOrgNodeRequest req, CancellationToken ct)
    {
        var node = await _db.OrgNodes.FirstOrDefaultAsync(o => o.Id == id && !o.DeleteFlg, ct)
            ?? throw new BusinessException(ErrorCodes.OrgNodeNotFound);

        if (req.ParentId == id)
        {
            throw new BusinessException(ErrorCodes.OrgNodeCycle);
        }

        node.NameVn = req.NameVn.Trim();
        if (!string.IsNullOrWhiteSpace(req.NameEn)) node.NameEn = req.NameEn.Trim();
        node.ParentId = req.ParentId;
        if (req.OrgOrder.HasValue) node.OrgOrder = req.OrgOrder;
        node.UpdatedBy = _currentUser.Username;
        node.UpdatedDate = DateTimeOffset.UtcNow;

        await _db.SaveChangesAsync(ct);
        return Ok(BaseResponse<OrgNodeDto>.Ok(ToDto(node), "Cập nhật đơn vị thành công"));
    }

    [HttpDelete("{id:long}")]
    [Authorize(Roles = "ADMIN,SYSTEM_ADMIN")]
    public async Task<ActionResult<BaseResponse<object>>> Delete(long id, CancellationToken ct)
    {
        var node = await _db.OrgNodes.FirstOrDefaultAsync(o => o.Id == id && !o.DeleteFlg, ct)
            ?? throw new BusinessException(ErrorCodes.OrgNodeNotFound);

        if (await _db.OrgNodes.AnyAsync(o => o.ParentId == id && !o.DeleteFlg, ct))
        {
            throw new BusinessException(ErrorCodes.OrgNodeHasChildren);
        }

        node.DeleteFlg = true;
        node.UpdatedBy = _currentUser.Username;
        node.UpdatedDate = DateTimeOffset.UtcNow;
        await _db.SaveChangesAsync(ct);

        return Ok(BaseResponse<object>.Ok(null, "Xóa đơn vị thành công"));
    }

    private static OrgNodeDto ToDto(OrgNode o) => new()
    {
        Id = o.Id,
        ParentId = o.ParentId,
        Code = o.Code,
        NameVn = o.NameVn,
        NameEn = o.NameEn,
        TypeCd = o.TypeCd,
        OrgOrder = o.OrgOrder
    };
}
