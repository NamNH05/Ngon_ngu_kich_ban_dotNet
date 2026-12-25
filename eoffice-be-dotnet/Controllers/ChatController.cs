using System.Text.Json;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using EOffice.Api.Common;
using EOffice.Api.Data;
using EOffice.Api.Services;

namespace EOffice.Api.Controllers;

[ApiController]
[Route("api/v1/chat")]
[Authorize]
public class ChatController : ControllerBase
{
    private readonly EOfficeDbContext _db;
    private readonly CurrentUserService _currentUser;
    private readonly ChatService _chatService;

    private static readonly JsonSerializerOptions JsonOpts = new()
    {
        PropertyNamingPolicy = JsonNamingPolicy.CamelCase
    };

    public ChatController(EOfficeDbContext db, CurrentUserService currentUser, ChatService chatService)
    {
        _db = db;
        _currentUser = currentUser;
        _chatService = chatService;
    }

    public record AskRequest(Guid? SessionId, string Message);

    public record ChatSessionDto(Guid Id, string Title, DateTimeOffset UpdatedDate);

    public record ChatMessageDto(
        Guid Id,
        string Role,
        string Content,
        List<ChatDocumentRefDto> References,
        DateTimeOffset CreatedDate
    );

    public record AskResponseDto(
        Guid SessionId,
        Guid MessageId,
        string Reply,
        List<ChatDocumentRefDto> References,
        List<string> Suggestions,
        string Engine
    );

    [HttpGet("suggestions")]
    public ActionResult<BaseResponse<List<string>>> Suggestions()
    {
        var items = _chatService.GetSuggestedQuestions(_currentUser.Role);
        return Ok(BaseResponse<List<string>>.Ok(items));
    }

    [HttpGet("sessions")]
    public async Task<ActionResult<BaseResponse<List<ChatSessionDto>>>> Sessions(CancellationToken ct)
    {
        await _chatService.EnsureTablesAsync(ct);
        var userId = _currentUser.RequireUserId();

        var sessions = await _db.ChatSessions
            .Where(s => s.UserId == userId && !s.DeleteFlg)
            .OrderByDescending(s => s.UpdatedDate)
            .Take(20)
            .Select(s => new ChatSessionDto(s.Id, s.Title, s.UpdatedDate))
            .ToListAsync(ct);

        return Ok(BaseResponse<List<ChatSessionDto>>.Ok(sessions));
    }

    [HttpGet("sessions/{sessionId:guid}/messages")]
    public async Task<ActionResult<BaseResponse<List<ChatMessageDto>>>> Messages(Guid sessionId, CancellationToken ct)
    {
        await _chatService.EnsureTablesAsync(ct);
        var userId = _currentUser.RequireUserId();

        var session = await _db.ChatSessions
            .FirstOrDefaultAsync(s => s.Id == sessionId && s.UserId == userId && !s.DeleteFlg, ct)
            ?? throw new BusinessException(ErrorCodes.NotFound, "Không tìm thấy cuộc trò chuyện");

        var msgs = await _db.ChatMessages
            .Where(m => m.SessionId == session.Id)
            .OrderBy(m => m.CreatedDate)
            .ToListAsync(ct);

        var dtos = msgs.Select(m =>
        {
            var refs = new List<ChatDocumentRefDto>();
            if (!string.IsNullOrWhiteSpace(m.ReferencesJson))
            {
                try
                {
                    refs = JsonSerializer.Deserialize<List<ChatDocumentRefDto>>(m.ReferencesJson, JsonOpts) ?? new();
                }
                catch { /* ignore malformed refs */ }
            }
            return new ChatMessageDto(m.Id, m.Role, m.Content, refs, m.CreatedDate);
        }).ToList();

        return Ok(BaseResponse<List<ChatMessageDto>>.Ok(dtos));
    }

    [HttpDelete("sessions/{sessionId:guid}")]
    public async Task<ActionResult<BaseResponse<object>>> DeleteSession(Guid sessionId, CancellationToken ct)
    {
        await _chatService.EnsureTablesAsync(ct);
        var userId = _currentUser.RequireUserId();

        var session = await _db.ChatSessions
            .FirstOrDefaultAsync(s => s.Id == sessionId && s.UserId == userId && !s.DeleteFlg, ct)
            ?? throw new BusinessException(ErrorCodes.NotFound, "Không tìm thấy cuộc trò chuyện");

        session.DeleteFlg = true;
        session.UpdatedDate = DateTimeOffset.UtcNow;
        await _db.SaveChangesAsync(ct);

        return Ok(BaseResponse<object>.Ok(null, "Đã xóa cuộc trò chuyện"));
    }

    [HttpPost("ask")]
    public async Task<ActionResult<BaseResponse<AskResponseDto>>> Ask([FromBody] AskRequest req, CancellationToken ct)
    {
        if (string.IsNullOrWhiteSpace(req.Message))
            throw new BusinessException(ErrorCodes.ValidationError, "Nội dung câu hỏi không được để trống");

        await _chatService.EnsureTablesAsync(ct);
        var userId = _currentUser.RequireUserId();
        var cleanMsg = req.Message.Trim();

        ChatSession? session = null;
        if (req.SessionId.HasValue)
        {
            session = await _db.ChatSessions
                .FirstOrDefaultAsync(s => s.Id == req.SessionId.Value && s.UserId == userId && !s.DeleteFlg, ct);
        }

        if (session == null)
        {
            var title = cleanMsg.Length > 50 ? cleanMsg[..50] + "..." : cleanMsg;
            session = new ChatSession
            {
                Id = Guid.NewGuid(),
                UserId = userId,
                Title = title,
                CreatedDate = DateTimeOffset.UtcNow,
                UpdatedDate = DateTimeOffset.UtcNow
            };
            _db.ChatSessions.Add(session);
            await _db.SaveChangesAsync(ct);
        }

        var result = await _chatService.GenerateReplyAsync(
            userId,
            _currentUser.Role,
            _currentUser.Username,
            session.Id,
            cleanMsg,
            ct
        );

        _db.ChatMessages.Add(new ChatMessage
        {
            Id = Guid.NewGuid(),
            SessionId = session.Id,
            Role = "user",
            Content = cleanMsg,
            CreatedDate = DateTimeOffset.UtcNow
        });

        var assistantMsg = new ChatMessage
        {
            Id = Guid.NewGuid(),
            SessionId = session.Id,
            Role = "assistant",
            Content = result.Reply,
            ReferencesJson = result.References.Count > 0 ? JsonSerializer.Serialize(result.References, JsonOpts) : null,
            CreatedDate = DateTimeOffset.UtcNow.AddMilliseconds(1)
        };
        _db.ChatMessages.Add(assistantMsg);

        session.UpdatedDate = DateTimeOffset.UtcNow;
        await _db.SaveChangesAsync(ct);

        return Ok(BaseResponse<AskResponseDto>.Ok(new AskResponseDto(
            session.Id,
            assistantMsg.Id,
            result.Reply,
            result.References,
            result.FollowUpSuggestions,
            result.Engine
        )));
    }
}
