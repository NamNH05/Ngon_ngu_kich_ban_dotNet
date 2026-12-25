using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace EOffice.Api.Data;

[Table("chat_sessions")]
public class ChatSession
{
    [Key]
    [Column("id")]
    public Guid Id { get; set; } = Guid.NewGuid();

    [Column("user_id")]
    public long UserId { get; set; }

    [Column("title")]
    public string Title { get; set; } = "Cuộc trò chuyện mới";

    [Column("delete_flg")]
    public bool DeleteFlg { get; set; } = false;

    [Column("created_date")]
    public DateTimeOffset CreatedDate { get; set; } = DateTimeOffset.UtcNow;

    [Column("updated_date")]
    public DateTimeOffset UpdatedDate { get; set; } = DateTimeOffset.UtcNow;
}

[Table("chat_messages")]
public class ChatMessage
{
    [Key]
    [Column("id")]
    public Guid Id { get; set; } = Guid.NewGuid();

    [Column("session_id")]
    public Guid SessionId { get; set; }

    [Column("role")]
    public string Role { get; set; } = "user";

    [Column("content")]
    public string Content { get; set; } = string.Empty;

    [Column("references_json", TypeName = "jsonb")]
    public string? ReferencesJson { get; set; }

    [Column("created_date")]
    public DateTimeOffset CreatedDate { get; set; } = DateTimeOffset.UtcNow;
}
