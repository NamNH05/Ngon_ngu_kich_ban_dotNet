using System.Net.Http.Json;
using System.Text;
using System.Text.Json;
using Microsoft.EntityFrameworkCore;
using EOffice.Api.Data;

namespace EOffice.Api.Services;

public record ChatDocumentRefDto(long Id, string Title, string? OfficialNumber, string? DraftCode, string Status);

public record ChatReplyResult(
    string Reply,
    List<ChatDocumentRefDto> References,
    List<string> FollowUpSuggestions,
    string Engine
);

public class ChatService
{
    private readonly EOfficeDbContext _db;
    private readonly IHttpClientFactory _httpClientFactory;
    private readonly IConfiguration _config;
    private readonly ILogger<ChatService> _logger;

    public ChatService(
        EOfficeDbContext db,
        IHttpClientFactory httpClientFactory,
        IConfiguration config,
        ILogger<ChatService> logger)
    {
        _db = db;
        _httpClientFactory = httpClientFactory;
        _config = config;
        _logger = logger;
    }

    public async Task EnsureTablesAsync(CancellationToken ct = default)
    {
        const string sql = """
            CREATE TABLE IF NOT EXISTS chat_sessions (
                id uuid PRIMARY KEY,
                user_id bigint NOT NULL,
                title varchar(255) NOT NULL,
                delete_flg boolean NOT NULL DEFAULT false,
                created_date timestamp with time zone NOT NULL DEFAULT now(),
                updated_date timestamp with time zone NOT NULL DEFAULT now()
            );
            CREATE INDEX IF NOT EXISTS idx_chat_sessions_user ON chat_sessions(user_id, delete_flg, updated_date DESC);

            CREATE TABLE IF NOT EXISTS chat_messages (
                id uuid PRIMARY KEY,
                session_id uuid NOT NULL REFERENCES chat_sessions(id) ON DELETE CASCADE,
                role varchar(32) NOT NULL,
                content text NOT NULL,
                references_json jsonb,
                created_date timestamp with time zone NOT NULL DEFAULT now()
            );
            CREATE INDEX IF NOT EXISTS idx_chat_messages_session ON chat_messages(session_id, created_date ASC);
            """;
        await _db.Database.ExecuteSqlRawAsync(sql, ct);
    }

    public List<string> GetSuggestedQuestions(string role)
    {
        var list = new List<string>
        {
            "Tôi có văn bản nào đang chờ xử lý?",
            "Tìm văn bản đã phát hành mới nhất",
            "Quy trình trình duyệt và phát hành văn bản gồm những bước nào?"
        };

        switch (role.ToUpperInvariant())
        {
            case "REVIEWER":
                list.Insert(0, "Văn bản nào đang chờ tôi ký nháy?");
                break;
            case "LEADER":
                list.Insert(0, "Văn bản nào đang chờ lãnh đạo phê duyệt?");
                break;
            case "CLERK":
                list.Insert(0, "Văn bản nào đang chờ cấp số và phát hành?");
                list.Add("Kiểm tra các sổ văn bản hiện có");
                break;
            case "ADMIN":
            case "SYSTEM_ADMIN":
                list.Add("Thống kê nhanh số lượng văn bản theo trạng thái");
                list.Add("Danh sách đơn vị phòng ban trong hệ thống");
                break;
            default:
                list.Insert(0, "Danh sách dự thảo của tôi");
                list.Add("Cách tạo dự thảo và trình duyệt văn bản?");
                break;
        }

        return list.Distinct().Take(6).ToList();
    }

    public async Task<ChatReplyResult> GenerateReplyAsync(
        long userId,
        string role,
        string username,
        Guid sessionId,
        string userMessage,
        CancellationToken ct = default)
    {
        var msgLower = userMessage.Trim().ToLowerInvariant();
        var isAdmin = role is "ADMIN" or "SYSTEM_ADMIN";
        var refs = new List<ChatDocumentRefDto>();
        var contextSb = new StringBuilder();

        // 1. Gather role- & permission-grounded context from PostgreSQL
        var accessibleQuery = _db.Documents.Where(d => !d.DeleteFlg);
        if (!isAdmin)
        {
            accessibleQuery = accessibleQuery.Where(d =>
                d.DrafterId == userId ||
                d.Status == "PUBLISHED" ||
                (role == "REVIEWER" && (d.Status == "PENDING_REVIEW" || d.Status == "SUBMITTED")) ||
                (role == "LEADER" && (d.Status == "PENDING_SIGN" || d.Status == "PENDING_APPROVAL" || d.Status == "PENDING_REVIEW" || d.Status == "PENDING_PUBLISH")) ||
                (role == "CLERK" && (d.Status == "PENDING_PUBLISH" || d.Status == "APPROVED")));
        }

        bool isPendingQuery = ContainsAny(msgLower, "chờ", "cần xử lý", "pending", "ký nháy", "phê duyệt", "duyệt", "phát hành", "cấp số");
        bool isDraftQuery = ContainsAny(msgLower, "dự thảo", "bản thảo", "draft", "của tôi");
        bool isStatsQuery = ContainsAny(msgLower, "thống kê", "bao nhiêu văn bản", "tổng số", "số lượng");
        bool isOrgQuery = ContainsAny(msgLower, "đơn vị", "phòng ban", "tổ chức", "org");
        bool isBookQuery = ContainsAny(msgLower, "sổ văn bản", "sổ đăng ký");
        bool isGuideQuery = ContainsAny(msgLower, "quy trình", "hướng dẫn", "cách tạo", "các bước", "làm sao");

        if (isStatsQuery)
        {
            var stats = await accessibleQuery
                .GroupBy(d => d.Status)
                .Select(g => new { Status = g.Key, Count = g.Count() })
                .ToListAsync(ct);

            contextSb.AppendLine("Thống kê văn bản bạn có quyền xem:");
            foreach (var s in stats)
            {
                contextSb.AppendLine($"- Trạng thái {TranslateStatus(s.Status)} ({s.Status}): {s.Count} văn bản");
            }
        }

        if (isPendingQuery)
        {
            var pendingStatuses = role.ToUpperInvariant() switch
            {
                "REVIEWER" => new[] { "PENDING_REVIEW", "SUBMITTED" },
                "LEADER" => new[] { "PENDING_SIGN", "PENDING_APPROVAL", "PENDING_REVIEW" },
                "CLERK" => new[] { "PENDING_PUBLISH", "APPROVED" },
                "ADMIN" or "SYSTEM_ADMIN" => new[] { "PENDING_REVIEW", "SUBMITTED", "PENDING_SIGN", "PENDING_APPROVAL", "PENDING_PUBLISH", "APPROVED" },
                _ => new[] { "DRAFT", "PENDING_REVIEW", "PENDING_SIGN", "PENDING_PUBLISH" }
            };

            var pendingDocs = await accessibleQuery
                .Where(d => pendingStatuses.Contains(d.Status))
                .OrderByDescending(d => d.UpdatedDate ?? d.CreatedDate)
                .Take(6)
                .ToListAsync(ct);

            contextSb.AppendLine($"Danh sách văn bản chờ xử lý ({pendingDocs.Count} văn bản):");
            foreach (var d in pendingDocs)
            {
                refs.Add(ToRef(d));
                contextSb.AppendLine($"- [ID:{d.Id}] \"{d.Title}\" | Trạng thái: {TranslateStatus(d.Status)} | Mã: {d.OfficialNumber ?? d.DraftCode ?? "N/A"}");
            }
        }

        if (isDraftQuery && !isPendingQuery)
        {
            var drafts = await _db.Documents
                .Where(d => !d.DeleteFlg && d.DrafterId == userId && d.Status == "DRAFT")
                .OrderByDescending(d => d.UpdatedDate ?? d.CreatedDate)
                .Take(6)
                .ToListAsync(ct);

            contextSb.AppendLine($"Danh sách dự thảo của bạn ({drafts.Count} văn bản):");
            foreach (var d in drafts)
            {
                refs.Add(ToRef(d));
                contextSb.AppendLine($"- [ID:{d.Id}] \"{d.Title}\" | Mã dự thảo: {d.DraftCode ?? "N/A"}");
            }
        }

        if (isBookQuery)
        {
            var books = await _db.DocumentBooks
                .Where(b => !b.DeleteFlg)
                .OrderByDescending(b => b.BookYear)
                .Take(8)
                .ToListAsync(ct);
            contextSb.AppendLine($"Các sổ văn bản hiện có ({books.Count} sổ):");
            foreach (var b in books)
            {
                contextSb.AppendLine($"- [{b.BookCode}] {b.BookName} (Năm {b.BookYear}, số hiện tại: {b.CurrentNumber}, trạng thái: {(b.IsClosed ? "Đã đóng" : "Đang mở")})");
            }
        }

        if (isOrgQuery)
        {
            var orgs = await _db.OrgNodes
                .Where(o => !o.DeleteFlg)
                .OrderBy(o => o.OrgOrder ?? 999)
                .Take(15)
                .ToListAsync(ct);
            contextSb.AppendLine($"Danh sách đơn vị/phòng ban ({orgs.Count} đơn vị):");
            foreach (var o in orgs)
            {
                contextSb.AppendLine($"- [{o.Code}] {o.NameVn} ({o.TypeCd})");
            }
        }

        // General document keyword search if user asks about specific document or "tìm" / "mới nhất"
        if (refs.Count == 0 && !isGuideQuery && !isOrgQuery && !isBookQuery && !isStatsQuery)
        {
            var searchTokens = ExtractKeywords(msgLower);
            var docQuery = accessibleQuery;

            if (ContainsAny(msgLower, "phát hành", "ban hành", "published"))
            {
                docQuery = docQuery.Where(d => d.Status == "PUBLISHED");
            }

            if (searchTokens.Count > 0)
            {
                foreach (var token in searchTokens.Take(3))
                {
                    var t = token;
                    docQuery = docQuery.Where(d =>
                        d.Title.ToLower().Contains(t) ||
                        (d.Summary != null && d.Summary.ToLower().Contains(t)) ||
                        (d.OfficialNumber != null && d.OfficialNumber.ToLower().Contains(t)) ||
                        (d.DraftCode != null && d.DraftCode.ToLower().Contains(t)));
                }
            }

            var matched = await docQuery
                .OrderByDescending(d => d.IssueDate ?? d.UpdatedDate ?? d.CreatedDate)
                .Take(5)
                .ToListAsync(ct);

            if (matched.Count > 0)
            {
                contextSb.AppendLine($"Văn bản liên quan tìm thấy ({matched.Count}):");
                foreach (var d in matched)
                {
                    refs.Add(ToRef(d));
                    contextSb.AppendLine($"- [ID:{d.Id}] \"{d.Title}\" | Số hiệu: {d.OfficialNumber ?? d.DraftCode ?? "Chưa cấp"} | Trạng thái: {TranslateStatus(d.Status)} | Tóm tắt: {Truncate(d.Summary, 140)}");
                }
            }
        }

        if (isGuideQuery)
        {
            contextSb.AppendLine("""
                Quy trình văn bản chuẩn trên hệ thống eOffice:
                1. Soạn thảo: Người dùng vào mục "Văn bản" -> Tạo dự thảo (nhập tiêu đề, loại văn bản, đơn vị, độ mật/khẩn, đính kèm file PDF/DOCX chính).
                2. Trình duyệt: Chọn luồng trình (Ký nháy / Phê duyệt lãnh đạo / Văn thư) và gửi duyệt.
                3. Ký nháy thể thức (REVIEWER): Kiểm tra thể thức, ký nháy hoặc yêu cầu chỉnh sửa.
                4. Phê duyệt (LEADER): Lãnh đạo xem xét, phê duyệt và ký số văn bản.
                5. Cấp số & Phát hành (CLERK/LEADER): Chọn sổ văn bản, cấp số hiệu chính thức và phát hành tới các đơn vị hoặc toàn hệ thống.
                """);
        }

        // Load recent conversation history for multi-turn context
        var history = await _db.ChatMessages
            .Where(m => m.SessionId == sessionId)
            .OrderByDescending(m => m.CreatedDate)
            .Take(6)
            .OrderBy(m => m.CreatedDate)
            .ToListAsync(ct);

        // 2. Try local Ollama first; fallback cleanly to deterministic DB answer
        var ollamaReply = await TryCallOllamaAsync(username, role, userMessage, contextSb.ToString(), history, ct);
        var finalReply = !string.IsNullOrWhiteSpace(ollamaReply)
            ? ollamaReply!
            : BuildFallbackReply(userMessage, contextSb.ToString(), refs, isGuideQuery);

        var followUps = GetSuggestedQuestions(role);
        return new ChatReplyResult(
            finalReply,
            refs.DistinctBy(r => r.Id).ToList(),
            followUps,
            !string.IsNullOrWhiteSpace(ollamaReply) ? "ollama" : "local-db"
        );
    }

    private async Task<string?> TryCallOllamaAsync(
        string username,
        string role,
        string userMessage,
        string dbContext,
        List<ChatMessage> history,
        CancellationToken ct)
    {
        var enabled = _config.GetValue<bool>("Ai:Enabled", true);
        if (!enabled) return null;

        var ollamaUrl = _config["Ai:OllamaUrl"]?.TrimEnd('/') ?? "http://ollama:11434";
        var model = _config["Ai:Model"] ?? "qwen2.5:1.5b";

        try
        {
            var client = _httpClientFactory.CreateClient("Ollama");
            client.Timeout = TimeSpan.FromSeconds(25);

            var messages = new List<object>
            {
                new
                {
                    role = "system",
                    content = $"""
                        Bạn là Trợ lý AI nội bộ của hệ thống quản lý văn bản eOffice.
                        Người dùng hiện tại: {username} (Vai trò: {role}).
                        Quy tắc bắt buộc:
                        - Trả lời bằng tiếng Việt ngắn gọn, rõ ràng, chuyên nghiệp.
                        - Chỉ dựa vào DỮ LIỆU HỆ THỐNG được cung cấp bên dưới; tuyệt đối KHÔNG bịa số hiệu văn bản hoặc thông tin không có trong dữ liệu.
                        - Nếu không tìm thấy dữ liệu phù hợp, hãy nói rõ và gợi ý người dùng thử từ khóa khác.

                        DỮ LIỆU HỆ THỐNG:
                        {(string.IsNullOrWhiteSpace(dbContext) ? "Không có bản ghi cụ thể nào khớp trực tiếp." : dbContext)}
                        """
                }
            };

            foreach (var h in history)
            {
                messages.Add(new { role = h.Role, content = h.Content });
            }
            messages.Add(new { role = "user", content = userMessage });

            var payload = new
            {
                model,
                messages,
                stream = false,
                options = new { temperature = 0.2, num_ctx = 2048 }
            };

            using var resp = await client.PostAsJsonAsync($"{ollamaUrl}/api/chat", payload, ct);
            if (!resp.IsSuccessStatusCode) return null;

            using var doc = await JsonDocument.ParseAsync(await resp.Content.ReadAsStreamAsync(ct), cancellationToken: ct);
            if (doc.RootElement.TryGetProperty("message", out var msgEl) &&
                msgEl.TryGetProperty("content", out var contentEl))
            {
                return contentEl.GetString()?.Trim();
            }
        }
        catch (Exception ex)
        {
            _logger.LogDebug(ex, "Ollama unavailable, falling back to local DB response");
        }

        return null;
    }

    private static string BuildFallbackReply(string userMessage, string dbContext, List<ChatDocumentRefDto> refs, bool isGuide)
    {
        if (!string.IsNullOrWhiteSpace(dbContext))
        {
            if (isGuide) return dbContext.Trim();
            if (refs.Count > 0)
            {
                return $"Dưới đây là kết quả tra cứu từ hệ thống cho yêu cầu của bạn:\n\n{dbContext.Trim()}\n\nBạn có thể bấm vào văn bản đính kèm bên dưới để mở trang chi tiết.";
            }
            return dbContext.Trim();
        }

        return "Hiện mình chưa tìm thấy văn bản nào khớp với từ khóa trong câu hỏi của bạn. Bạn có thể chọn một trong các câu hỏi gợi ý bên dưới hoặc nhập rõ hơn tên/số hiệu văn bản cần tìm.";
    }

    private static ChatDocumentRefDto ToRef(Document d) =>
        new(d.Id, d.Title, d.OfficialNumber, d.DraftCode, d.Status);

    private static bool ContainsAny(string text, params string[] terms) =>
        terms.Any(t => text.Contains(t, StringComparison.OrdinalIgnoreCase));

    private static string TranslateStatus(string status) => status switch
    {
        "DRAFT" => "Dự thảo",
        "PENDING_REVIEW" or "SUBMITTED" => "Chờ ký nháy / Rà soát",
        "PENDING_SIGN" or "PENDING_APPROVAL" => "Chờ phê duyệt / Ký số",
        "PENDING_PUBLISH" or "APPROVED" => "Chờ cấp số & Phát hành",
        "PUBLISHED" => "Đã phát hành",
        "REJECTED" => "Đã từ chối",
        "REVOKED" => "Đã thu hồi",
        _ => status
    };

    private static string Truncate(string? value, int maxLen)
    {
        if (string.IsNullOrWhiteSpace(value)) return "Không có";
        var v = value.Trim();
        return v.Length <= maxLen ? v : v[..maxLen] + "...";
    }

    private static List<string> ExtractKeywords(string input)
    {
        var stopWords = new HashSet<string>(StringComparer.OrdinalIgnoreCase)
        {
            "tìm", "kiếm", "văn", "bản", "công", "cho", "tôi", "xem", "danh", "sách",
            "mới", "nhất", "đã", "phát", "hành", "ban", "về", "nào", "có", "của", "là", "gì", "các"
        };

        return input
            .Split(new[] { ' ', ',', '.', '?', '!', ':', ';' }, StringSplitOptions.RemoveEmptyEntries)
            .Where(w => w.Length >= 2 && !stopWords.Contains(w))
            .Distinct()
            .ToList();
    }
}
