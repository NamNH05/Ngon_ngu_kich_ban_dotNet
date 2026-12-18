using System.Text.Json;
using EOffice.Api.Data;

namespace EOffice.Api.Services;

public class AuditLogService
{
    private readonly EOfficeDbContext _db;

    public AuditLogService(EOfficeDbContext db)
    {
        _db = db;
    }

    public async Task LogChangeAsync(string tableName, string objectId, string action, string changedBy, object? beforeData, object? afterData, CancellationToken ct = default)
    {
        try
        {
            _db.ChangeHistoryLogs.Add(new ChangeHistoryLog
            {
                Id = Guid.NewGuid(),
                TableName = tableName,
                ObjectId = objectId,
                Action = action,
                ChangedBy = string.IsNullOrWhiteSpace(changedBy) ? "system" : changedBy,
                ChangedAt = DateTimeOffset.UtcNow,
                SourceService = "eoffice-be-dotnet",
                BeforeData = beforeData != null ? JsonSerializer.Serialize(beforeData) : null,
                AfterData = afterData != null ? JsonSerializer.Serialize(afterData) : null
            });
            await _db.SaveChangesAsync(ct);
        }
        catch
        {
            // Non-blocking audit log
        }
    }
}
