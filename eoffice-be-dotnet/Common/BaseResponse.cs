using System.Text.Json.Serialization;

namespace EOffice.Api.Common;

public class BaseResponse<T>
{
    public bool Success { get; set; }

    [JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)]
    public T? Data { get; set; }

    [JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)]
    public string? Message { get; set; }

    [JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)]
    public string? ErrorCode { get; set; }

    public DateTimeOffset Timestamp { get; set; } = DateTimeOffset.UtcNow;

    public static BaseResponse<T> Ok(T? data, string message = "Thành công") => new()
    {
        Success = true,
        Data = data,
        Message = message,
        Timestamp = DateTimeOffset.UtcNow
    };

    public static BaseResponse<T> Fail(string message, string? errorCode = null) => new()
    {
        Success = false,
        Message = message,
        ErrorCode = errorCode,
        Timestamp = DateTimeOffset.UtcNow
    };
}
